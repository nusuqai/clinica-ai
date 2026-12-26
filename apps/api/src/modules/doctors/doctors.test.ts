import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { DayOfWeek } from "@prisma/client";
import { prisma } from "@clinica/core/lib/prisma";
import { EMPTY_DOCTOR_FORM } from "@clinica/core/lib/validations/doctor";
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
/** Holds `doctors`, in branch A only. */
let limited: string;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  const branchIds = [a.branchA.id];
  limited = (await makeMember(a.id, { role: "STAFF", permissions: ["doctors"], branchIds })).id;
});
after(() => api.close());

const send = (user: string, method: string, path: string, body?: unknown, clinic = a) =>
  api.call(path, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const form = (extra: object = {}) => ({
  ...EMPTY_DOCTOR_FORM,
  fullName: "Dr New",
  specialtyId: "__new__",
  newSpecialtyName: "Skin",
  branchIds: [a.branchA.id],
  ...extra,
});
const rule = (extra: object = {}) => ({
  branchId: a.branchA.id,
  dayOfWeek: "SAT",
  startTime: "09:00",
  endTime: "10:00",
  slotDurationMin: 30,
  mode: "SLOT_BASED",
  estimatedDurationMin: null,
  capType: "NONE",
  dailyCap: null,
  dailyCapMinutes: null,
  serviceIds: [],
  referralOnly: false,
  note: null,
  ...extra,
});
const branchesOf = async (doctorId: string) =>
  (await prisma.doctorBranch.findMany({ where: { doctorId } })).map((x) => x.branchId).sort();

test("doctors need the `doctors` permission, in this clinic", async () => {
  const other = (await makeMember(a.id, { role: "STAFF", permissions: ["appointments"] })).id;
  const patient = (await makeMember(a.id, { role: "PATIENT" })).id;
  for (const user of [other, patient]) {
    assert.equal((await send(user, "GET", "doctors")).status, 403);
    assert.equal((await send(user, "POST", "doctors", form())).status, 403);
  }
  assert.equal((await send(admin, "GET", "doctors", undefined, b)).status, 403);
  assert.equal((await api.call("doctors", { clinic: a })).status, 401);
});

test("a doctor is created with the drafted rules, all or nothing", async () => {
  const made = await send(admin, "POST", "doctors", form({ rules: [rule()] }));
  assert.equal(made.status, 201);
  const doctorId = String(made.body.id);
  const saved = await prisma.doctor.findUniqueOrThrow({
    where: { id: doctorId },
    include: { specialty: true, availabilityRules: true },
  });
  assert.deepEqual([saved.clinicId, saved.specialty?.name], [a.id, "Skin"]);
  assert.equal(saved.availabilityRules.length, 1);

  // A rule in a branch the doctor doesn't work at: nothing is left behind.
  const bad = form({ fullName: "Dr Half", rules: [rule(), rule({ branchId: a.branchB.id })] });
  assert.equal((await send(admin, "POST", "doctors", bad)).status, 422);
  assert.equal(await prisma.doctor.count({ where: { clinicId: a.id, fullName: "Dr Half" } }), 0);
});

test("bad input is refused before it is saved", async () => {
  const bad = [
    form({ fullName: " " }),
    form({ specialtyId: "" }),
    form({ yearsOfExperience: "2.5" }),
    form({ branchIds: ["nope"] }),
    // Would make slots forever.
    form({ rules: [rule({ slotDurationMin: 0 })] }),
    form({ rules: [rule({ dayOfWeek: "NODAY" })] }),
  ];
  for (const body of bad) assert.equal((await send(admin, "POST", "doctors", body)).status, 400);
  const foreign = form({ branchIds: [b.branchA.id] });
  assert.equal((await send(admin, "POST", "doctors", foreign)).status, 422);
});

test("a member limited to a branch keeps to it", async () => {
  assert.equal((await send(limited, "POST", "doctors", form({ branchIds: [] }))).status, 422);
  const elsewhere = form({ branchIds: [a.branchB.id] });
  assert.equal((await send(limited, "POST", "doctors", elsewhere)).status, 422);

  const both = form({ fullName: "Dr Both", branchIds: [a.branchA.id, a.branchB.id] });
  const shared = String((await send(admin, "POST", "doctors", both)).body.id);
  // Editing leaves the branch they can't see in place.
  const edit = form({ fullName: "Dr Edited", bio: "" });
  assert.equal((await send(limited, "PUT", `doctors/${shared}`, edit)).status, 200);
  assert.deepEqual(await branchesOf(shared), [a.branchA.id, a.branchB.id].sort());
  // These would reach the other branch.
  assert.equal(
    (await send(limited, "PATCH", `doctors/${shared}`, { isActive: false })).status,
    403
  );
  assert.equal((await send(limited, "DELETE", `doctors/${shared}`)).status, 403);

  const hidden = (await makeBookableSlot(a, a.branchB.id)).doctor.id;
  assert.equal((await send(limited, "PUT", `doctors/${hidden}`, edit)).status, 404);
  assert.equal((await send(limited, "GET", `doctors/${hidden}/rules`)).status, 404);
  const list = await send(limited, "GET", `doctors?branchId=${a.branchB.id}&branchScope=`);
  const ids = (list.body.items as { id: string }[]).map((d) => d.id);
  assert.ok(ids.includes(shared) && !ids.includes(hidden));
});

test("another clinic's doctor, rule and slot aren't there", async () => {
  const theirs = await makeBookableSlot(b);
  const theirRule = await prisma.availabilityRule.create({
    data: {
      clinicId: b.id,
      doctorId: theirs.doctor.id,
      branchId: b.branchA.id,
      dayOfWeek: DayOfWeek.SUN,
      startTime: "09:00",
      endTime: "10:00",
    },
  });
  const calls = [
    ["PUT", `doctors/${theirs.doctor.id}`, form()],
    ["PATCH", `doctors/${theirs.doctor.id}`, { isActive: false }],
    ["DELETE", `doctors/${theirs.doctor.id}`],
    ["POST", `doctors/${theirs.doctor.id}/rules`, rule()],
    ["GET", `doctors/${theirs.doctor.id}/slots?date=2030-01-01`],
    ["PATCH", `availability-rules/${theirRule.id}`, { isActive: false }],
    ["DELETE", `availability-rules/${theirRule.id}`],
    ["POST", `availability-rules/${theirRule.id}/slots`],
    ["POST", `slots/${theirs.slot.id}/toggle-blocked`],
    ["DELETE", `doctors/${randomUUID()}`],
    ["DELETE", "doctors/not-an-id"],
  ] as const;
  for (const [method, path, body] of calls) {
    assert.equal((await send(admin, method, path, body)).status, 404, `${method} ${path}`);
  }
  assert.ok(await prisma.availabilityRule.findUnique({ where: { id: theirRule.id } }));
});

test("rules make slots, and a slot can be blocked and opened", async () => {
  const { doctor, slot } = await makeBookableSlot(a);
  const path = `doctors/${doctor.id}`;
  const outside = rule({ branchId: a.branchB.id });
  assert.equal((await send(admin, "POST", `${path}/rules`, outside)).status, 422);
  assert.equal((await send(limited, "POST", `${path}/rules`, outside)).status, 404);
  assert.equal((await send(limited, "POST", `${path}/rules`, rule())).status, 201);

  const { body } = await send(admin, "GET", `${path}/rules`);
  const [saved] = Object.values(body) as { id: string; dayOfWeek: string }[];
  assert.equal(saved.dayOfWeek, "SAT");
  assert.ok((await prisma.slot.count({ where: { ruleId: saved.id } })) >= 8);
  const again = await send(admin, "POST", `availability-rules/${saved.id}/slots`);
  assert.deepEqual([again.status, again.body.count], [201, 0]);
  const off = await send(admin, "PATCH", `availability-rules/${saved.id}`, { isActive: false });
  assert.equal(off.status, 200);

  const day = slot.date.toISOString().slice(0, 10);
  const blocked = async () => {
    const res = await send(admin, "GET", `${path}/slots?date=${day}`);
    const slots = Object.values(res.body) as {
      id: string;
      startTime: string;
      isBlocked: boolean;
    }[];
    return slots.find((s) => s.id === slot.id)?.isBlocked;
  };
  assert.equal(await blocked(), false);
  assert.equal((await send(admin, "POST", `slots/${slot.id}/toggle-blocked`)).status, 200);
  assert.equal(await blocked(), true);
  assert.equal((await send(admin, "GET", `${path}/slots?date=tomorrow`)).status, 400);

  assert.equal((await send(admin, "DELETE", `availability-rules/${saved.id}`)).status, 200);
  assert.equal((await send(admin, "DELETE", path)).status, 200);
});
