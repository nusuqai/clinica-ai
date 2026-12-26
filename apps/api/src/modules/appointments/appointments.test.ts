import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { DayOfWeek, type AvailabilityMode } from "@prisma/client";
import { prisma } from "@clinica/core/lib/prisma";
import {
  makeBookableSlot,
  makeClinic,
  makeMember,
  type TestClinic,
} from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let admin: string;
/** Holds `appointments`, in branch A only. */
let limited: string;
let phone = 201_000_000_000 + (Date.now() % 100_000_000) * 10;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  const branchIds = [a.branchA.id];
  limited = (await makeMember(a.id, { role: "STAFF", permissions: ["appointments"], branchIds }))
    .id;
});
after(() => api.close());

const send = (user: string, method: string, path: string, body?: unknown, clinic = a) =>
  api.call(path, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const newPatient = () => ({ fullName: "Walk In", phone: String(++phone) });
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const DAYS = Object.values(DayOfWeek);

async function book(branchId = a.branchA.id) {
  const { doctor, slot } = await makeBookableSlot(a, branchId);
  const body = { patient: newPatient(), doctorId: doctor.id, slotId: slot.id };
  const res = await send(admin, "POST", "appointments", body);
  assert.equal(res.status, 201, String(res.body.error));
  return { id: String(res.body.appointmentId), doctor, slot };
}
/** A doctor working every day in a mode booked by the day. */
async function dayDoctor(mode: AvailabilityMode) {
  const { doctor } = await makeBookableSlot(a);
  await prisma.slot.deleteMany({ where: { doctorId: doctor.id } });
  await prisma.availabilityRule.createMany({
    data: DAYS.map((dayOfWeek) => ({
      clinicId: a.id,
      doctorId: doctor.id,
      branchId: a.branchA.id,
      dayOfWeek,
      startTime: "09:00",
      endTime: "17:00",
      mode,
      estimatedDurationMin: 10,
    })),
  });
  return doctor;
}
const bookDay = async (doctorId: string, date: string) => {
  const body = { patient: newPatient(), doctorId, date };
  const res = await send(admin, "POST", "appointments", body);
  assert.equal(res.status, 201, String(res.body.error));
  return String(res.body.appointmentId);
};

test("booking for a patient: confirmed at once, and only by who may", async () => {
  const { id, doctor, slot } = await book();
  const row = await prisma.appointment.findUniqueOrThrow({ where: { id } });
  assert.deepEqual([row.status, row.clinicId], ["CONFIRMED", a.id]);

  const again = { patient: newPatient(), doctorId: doctor.id, slotId: slot.id };
  assert.equal((await send(admin, "POST", "appointments", again)).status, 422);
  const reader = (await makeMember(a.id, { role: "STAFF", permissions: ["doctors"] })).id;
  assert.equal((await send(reader, "POST", "appointments", again)).status, 403);
  assert.equal((await send(admin, "POST", "appointments", { doctorId: doctor.id })).status, 400);

  const hidden = await makeBookableSlot(a, a.branchB.id);
  const theirs = await makeBookableSlot(b);
  const attempt = (x: typeof hidden) => ({
    patient: newPatient(),
    doctorId: x.doctor.id,
    slotId: x.slot.id,
  });
  assert.equal((await send(limited, "POST", "appointments", attempt(hidden))).status, 422);
  assert.equal((await send(admin, "POST", "appointments", attempt(theirs))).status, 422);
  // Someone who isn't a patient here can't be booked by id.
  const stranger = (await makeMember(b.id, { role: "PATIENT" })).id;
  const forStranger = { ...attempt(await makeBookableSlot(a)), patient: { id: stranger } };
  assert.equal((await send(admin, "POST", "appointments", forStranger)).status, 422);
});

test("the list keeps to the member's branches, and holds only what the board shows", async () => {
  const mine = await book();
  const hidden = await book(a.branchB.id);
  const ids = async (user: string, query: string) => {
    const res = await send(user, "GET", `appointments?${query}`);
    assert.equal(res.status, 200);
    return (res.body.items as { id: string }[]).map((x) => x.id);
  };
  assert.ok((await ids(admin, "")).includes(hidden.id));
  const seen = await ids(limited, `branchScope=${a.branchB.id}`);
  assert.ok(seen.includes(mine.id) && !seen.includes(hidden.id));
  assert.deepEqual(await ids(limited, `branchId=${a.branchB.id}`), []);
  assert.deepEqual(await ids(admin, `doctorId=${mine.doctor.id}&offset=1`), []);
  assert.deepEqual(await ids(admin, `doctorId=${mine.doctor.id}&page=1`), [mine.id]);
  assert.equal((await send(admin, "GET", "appointments?status=NOPE")).status, 400);

  const { body } = await send(admin, "GET", `appointments?doctorId=${mine.doctor.id}`);
  const [row] = body.items as Record<string, unknown>[];
  assert.equal(typeof row.createdAt, "string");
  assert.ok(!("finalTotal" in row) && !("clinicId" in row));
});

test("a finished or cancelled visit can't be moved to another status", async () => {
  const { id, slot } = await book();
  const move = (status: string, user = admin, extra = {}) =>
    send(user, "PUT", `appointments/${id}/status`, { status, ...extra });
  assert.equal((await move("GONE")).status, 400);
  assert.equal((await move("CANCELLED", limited, { cancellationReason: "asked" })).status, 200);
  const row = await prisma.appointment.findUniqueOrThrow({ where: { id } });
  assert.deepEqual([row.status, row.cancellationReason], ["CANCELLED", "asked"]);
  assert.equal((await move("CONFIRMED")).status, 422);
  const freed = await prisma.slot.findUniqueOrThrow({ where: { id: slot.id } });
  assert.equal(freed.heldById, null);
});

test("another clinic's or branch's appointment isn't there", async () => {
  const hidden = await book(a.branchB.id);
  const outsider = (await makeMember(b.id, { role: "ADMIN" })).id;
  const calls = [
    ["PUT", "status", { status: "CANCELLED" }],
    ["PUT", "time", { time: "10:00" }],
    ["PUT", "date", { date: inDays(1), time: null }],
    ["PUT", `items/${randomUUID()}/price`, { price: 5 }],
    ["GET", "day-only-dates"],
    ["POST", "arrive"],
    ["POST", "skip"],
    ["POST", "recall"],
  ] as const;
  for (const [method, what, body] of calls) {
    const path = `appointments/${hidden.id}/${what}`;
    assert.equal((await send(limited, method, path, body)).status, 404, what);
    assert.equal((await send(outsider, method, path, body, b)).status, 404, what);
  }
  const row = await prisma.appointment.findUniqueOrThrow({ where: { id: hidden.id } });
  assert.equal(row.status, "CONFIRMED");
});

test("a day-only visit gets its time, and moves to another of the doctor's days", async () => {
  const doctor = await dayDoctor("DAY_ONLY");
  const id = await bookDay(doctor.id, inDays(2));
  const path = `appointments/${id}`;
  const time = await send(limited, "PUT", `${path}/time`, { time: "18:30" });
  assert.equal(time.status, 200);
  // Saved all the same, with a warning: the doctor finishes at 17:00.
  assert.equal(time.body.scheduledTime, "18:30");
  assert.equal(typeof time.body.warning, "string");
  assert.equal((await send(limited, "PUT", `${path}/time`, { time: "25:00" })).status, 422);

  const dates = Object.values((await send(limited, "GET", `${path}/day-only-dates`)).body);
  assert.ok((dates as { date: string }[]).some((d) => d.date === inDays(3)));
  const moved = await send(limited, "PUT", `${path}/date`, { date: inDays(3), time: null });
  assert.deepEqual([moved.status, moved.body.bookingDate], [200, inDays(3)]);
  assert.equal(
    (await send(limited, "PUT", `${path}/date`, { date: "soon", time: null })).status,
    400
  );
});

test("a queue: next, skip, recall and tracking", async () => {
  const doctor = await dayDoctor("ORDER_BASED");
  const day = inDays(1);
  const [first, second] = [await bookDay(doctor.id, day), await bookDay(doctor.id, day)];
  const read = async (user = limited) => {
    const res = await send(user, "GET", `doctors/${doctor.id}/queue?date=${day}`);
    assert.equal(res.status, 200);
    return res.body.queue as {
      id: string;
      currentOrder: number;
      trackCurrentOrder: boolean;
      patients: { id: string; orderNumber: number; status: string; skipped: boolean }[];
    };
  };
  const queue = await read();
  assert.deepEqual(
    queue.patients.map((p) => [p.id, p.orderNumber]),
    [
      [first, 1],
      [second, 2],
    ]
  );
  const next = () => send(limited, "POST", `queues/${queue.id}/next`);
  assert.deepEqual((await next()).body.currentOrder, 1);
  assert.equal((await send(limited, "POST", `appointments/${first}/skip`)).status, 200);
  assert.equal((await read()).currentOrder, 2);
  const recalled = await send(limited, "POST", `appointments/${first}/recall`);
  assert.deepEqual([recalled.status, recalled.body.orderNumber], [200, 1]);
  assert.equal((await next()).body.currentOrder, 2);
  assert.deepEqual(
    (await read()).patients.map((p) => p.status),
    ["COMPLETED", "CONFIRMED"]
  );
  const off = await send(limited, "PUT", `queues/${queue.id}/tracking`, { enabled: false });
  assert.equal(off.status, 200);
  assert.equal((await read()).trackCurrentOrder, false);

  // A member of the other branch, and another clinic, see no such queue.
  const branchIds = [a.branchB.id];
  const other = (await makeMember(a.id, { role: "STAFF", permissions: ["doctors"], branchIds })).id;
  assert.equal(await read(other), null);
  assert.equal((await send(other, "POST", `queues/${queue.id}/next`)).status, 404);
  const outsider = (await makeMember(b.id, { role: "ADMIN" })).id;
  assert.equal((await send(outsider, "POST", `queues/${queue.id}/next`, undefined, b)).status, 404);
});

test("first come, first served: the number is given on arrival, once", async () => {
  const doctor = await dayDoctor("ARRIVAL_BASED");
  const id = await bookDay(doctor.id, inDays(1));
  for (let i = 0; i < 2; i++) {
    const res = await send(limited, "POST", `appointments/${id}/arrive`);
    assert.deepEqual([res.status, res.body.orderNumber], [200, 1]);
  }
});
