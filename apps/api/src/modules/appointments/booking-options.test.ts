import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import {
  makeBookableSlot,
  makeClinic,
  makeMember,
  makeQueueDay,
  type TestClinic,
} from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let patient: string;
let made: Awaited<ReturnType<typeof makeBookableSlot>>;
let date: string;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  patient = (await makeMember(a.id, { role: "PATIENT" })).id;
  made = await makeBookableSlot(a);
  date = made.slot.date.toISOString().slice(0, 10);
});
after(() => api.close());

const get = (path: string, user: string | undefined = patient, clinic = a) =>
  api.call(`booking/doctors/${path}`, { user, clinic });
const preview = (body: object, user = patient, clinic = a) =>
  api.call("booking/preview", { user, clinic, method: "POST", body: JSON.stringify(body) });
const list = (body: Record<string, unknown>) => Object.values(body) as Record<string, unknown>[];

test("a doctor's services, days and free times", async () => {
  const { doctor, service, slot } = made;
  const [offered] = list((await get(`${doctor.id}/services`)).body);
  assert.deepEqual([offered.id, offered.price, offered.durationMin], [service.id, 200, 30]);

  const forService = `serviceIds=${service.id}`;
  assert.deepEqual(list((await get(`${doctor.id}/days?${forService}`)).body), [
    { date, mode: "SLOT_BASED" },
  ]);
  const times = await get(`${doctor.id}/slots?date=${date}&${forService}`);
  assert.deepEqual(list(times.body), [
    {
      id: slot.id,
      startTime: slot.startTime.toISOString(),
      endTime: slot.endTime.toISOString(),
    },
  ]);
  // A service this doctor doesn't provide: no day fits it.
  const other = await makeBookableSlot(a);
  const misfit = await get(`${doctor.id}/days?serviceIds=${service.id},${other.service.id}`);
  assert.deepEqual(list(misfit.body), []);
  assert.deepEqual((await get(`${doctor.id}/queue?date=${date}`)).body, { queue: null });

  assert.equal((await get(`${doctor.id}/slots?date=tomorrow`)).status, 400);
  assert.equal((await get(`${doctor.id}/days?serviceIds=nonsense`)).status, 400);
});

test("only for this clinic's members, and its doctors", async () => {
  const paths = ["services", "days", `slots?date=${date}`, `queue?date=${date}`];
  const stranger = (await makeMember(b.id, { role: "PATIENT" })).id;
  for (const path of paths) {
    assert.equal(
      (await api.call(`booking/doctors/${made.doctor.id}/${path}`, { clinic: a })).status,
      401
    );
    assert.equal((await get(`${made.doctor.id}/${path}`, stranger)).status, 403);
    assert.equal((await get(`${made.doctor.id}/${path}`, stranger, b)).status, 404);
  }
  const body = {
    doctorId: made.doctor.id,
    slotId: made.slot.id,
    items: [{ serviceId: made.service.id }],
  };
  assert.equal((await preview(body, stranger, b)).status, 422);
});

test("a member limited to some branches is offered times in them only", async () => {
  const limited = async (branchId: string) =>
    (
      await makeMember(a.id, {
        role: "STAFF",
        permissions: ["appointments"],
        branchIds: [branchId],
      })
    ).id;
  const [inA, inB] = await Promise.all([limited(a.branchA.id), limited(a.branchB.id)]);
  // The doctor works in both; their one slot is in A.
  await prisma.doctorBranch.create({
    data: { doctorId: made.doctor.id, branchId: a.branchB.id, clinicId: a.id },
  });
  assert.equal(list((await get(`${made.doctor.id}/days`, inA)).body).length, 1);
  assert.equal(list((await get(`${made.doctor.id}/days`, inB)).body).length, 0);
  const body = {
    doctorId: made.doctor.id,
    slotId: made.slot.id,
    items: [{ serviceId: made.service.id }],
  };
  assert.equal((await preview(body, inA)).status, 200);
  assert.equal((await preview(body, inB)).status, 422);
});

test("the price of a visit, and the packages that could pay for it", async () => {
  const { doctor, service, slot } = made;
  const body = { doctorId: doctor.id, slotId: slot.id, items: [{ serviceId: service.id }] };
  const owned = await prisma.patientPackage.create({
    data: {
      clinicId: a.id,
      patientId: patient,
      branchId: a.branchA.id,
      name: "Ten visits",
      source: "PURCHASE",
      basePrice: 100,
      pricePaid: 100,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60_000),
      balances: { create: { creditType: "SESSIONS", total: 10, serviceIds: [service.id] } },
    },
  });
  const packagesFor = async (user: string, extra: object = {}) => {
    const res = await preview({ ...body, ...extra }, user);
    assert.deepEqual(
      [res.status, res.body.estimatedTotal, res.body.totalDurationMin],
      [200, 200, 30]
    );
    const [line] = res.body.lines as { packages: { patientPackageId: string }[] }[];
    return line.packages.map((p) => p.patientPackageId);
  };
  assert.deepEqual(await packagesFor(patient), [owned.id]);
  // A patient can't look into another's packages; the team can, when it books.
  const nosy = (await makeMember(a.id, { role: "PATIENT" })).id;
  assert.deepEqual(await packagesFor(nosy, { patientId: patient }), []);
  const team = (permissions: string[]) => makeMember(a.id, { role: "STAFF", permissions });
  const [desk, inbox] = await Promise.all([team(["appointments"]), team(["messages"])]);
  assert.deepEqual(await packagesFor(desk.id, { patientId: patient }), [owned.id]);
  assert.deepEqual(await packagesFor(inbox.id, { patientId: patient }), []);

  assert.equal((await preview({ ...body, items: [] })).status, 400);
  assert.equal((await preview({ ...body, slotId: null })).status, 422);
});

test("a day by numbers says how many places are left", async () => {
  const { doctor, service } = await makeBookableSlot(a);
  await prisma.slot.deleteMany({ where: { doctorId: doctor.id } });
  await makeQueueDay(a, doctor.id, 2);
  const res = await get(`${doctor.id}/queue?date=${date}&serviceIds=${service.id}`);
  assert.deepEqual(res.body.queue, {
    mode: "order",
    available: true,
    remaining: 2,
    nextOrderNumber: 1,
    currentOrder: 0,
    estimatedDurationMin: 30,
    expectedTime: "10:00",
  });
  const priced = await preview({ doctorId: doctor.id, date, items: [{ serviceId: service.id }] });
  assert.equal(priced.body.estimatedTotal, 200);
});
