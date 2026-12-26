import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import { NEW_SPECIALTY } from "@clinica/core/lib/validations/doctor";
import {
  makeBookableSlot,
  makeClinic,
  makeDoctorVisit,
  makeMember,
  type TestClinic,
} from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
/** Two doctors of the clinic, each with a visit. */
let mine: Awaited<ReturnType<typeof makeDoctorVisit>>;
let theirs: typeof mine;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  [mine, theirs] = await Promise.all([makeDoctorVisit(a), makeDoctorVisit(a)]);
});
after(() => api.close());

const send = (user: string, method: string, path: string, body?: unknown, clinic = a) =>
  api.call(`doctor/${path}`, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const ids = (body: Record<string, unknown>) => (body.items as { id: string }[]).map((x) => x.id);

const rule = () => ({
  branchId: a.branchA.id,
  dayOfWeek: "SUN",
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
});

test("only for a doctor of this clinic", async () => {
  const admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  const patient = mine.patient.id;
  /** A doctor's login whose doctor row was deleted. */
  const orphan = (await makeMember(a.id, { role: "DOCTOR" })).id;
  const elsewhere = (await makeDoctorVisit(b)).login;
  for (const user of [admin, patient, orphan, elsewhere]) {
    assert.equal((await send(user, "GET", "appointments")).status, 403);
    assert.equal((await send(user, "POST", "rules", rule())).status, 403);
  }
});

test("the lists hold the doctor's own visits and patients", async () => {
  const { status, body } = await send(mine.login, "GET", "appointments");
  assert.equal(status, 200);
  assert.deepEqual(ids(body), [mine.visit.id]);
  const [row] = body.items as Record<string, unknown>[];
  assert.equal(row.hasRecord, false);
  assert.equal((row.slot as { startTime: string }).startTime, mine.slot.startTime.toISOString());
  // Not even by asking for the other doctor.
  const asked = await send(mine.login, "GET", `appointments?doctorId=${theirs.doctor.id}`);
  assert.deepEqual(ids(asked.body), [mine.visit.id]);
  assert.deepEqual(ids((await send(mine.login, "GET", "appointments?status=PENDING")).body), []);
  assert.equal((await send(mine.login, "GET", "appointments?status=NOPE")).status, 400);

  const patients = await send(mine.login, "GET", "patients");
  assert.deepEqual(ids(patients.body), [mine.patient.id]);
  assert.deepEqual(ids((await send(mine.login, "GET", "patients?query=nobody-here")).body), []);
});

test("another doctor's visits, rules and slots aren't there", async () => {
  const other = await prisma.availabilityRule.create({
    data: {
      clinicId: a.id,
      doctorId: theirs.doctor.id,
      branchId: a.branchA.id,
      dayOfWeek: "SUN",
      startTime: "09:00",
      endTime: "10:00",
    },
  });
  const visit = `appointments/${theirs.visit.id}`;
  for (const [method, path, body] of [
    ["PUT", `${visit}/status`, { status: "CANCELLED" }],
    ["PUT", `${visit}/time`, { time: "10:00" }],
    ["PUT", `${visit}/notes`, { notes: "x" }],
    ["PUT", `${visit}/items/${theirs.visit.items[0].id}/price`, { price: 1 }],
    ["PATCH", `rules/${other.id}`, { isActive: false }],
    ["POST", `rules/${other.id}/slots`],
    ["DELETE", `rules/${other.id}`],
    ["POST", `slots/${theirs.slot.id}/toggle-blocked`],
    ["PUT", `appointments/${randomUUID()}/notes`, { notes: "x" }],
  ] as const) {
    assert.equal((await send(mine.login, method, path, body)).status, 404, `${method} ${path}`);
  }
  const row = await prisma.appointment.findUniqueOrThrow({ where: { id: theirs.visit.id } });
  assert.deepEqual([row.status, row.doctorNotes], ["CONFIRMED", null]);
});

test("notes, and a status that can't be taken back", async () => {
  const { login, visit } = await makeDoctorVisit(a);
  const path = `appointments/${visit.id}`;
  assert.equal((await send(login, "PUT", `${path}/notes`, { notes: "allergic" })).status, 200);
  const cancel = { status: "CANCELLED", cancellationReason: "travel" };
  assert.equal((await send(login, "PUT", `${path}/status`, cancel)).status, 200);
  assert.equal((await send(login, "PUT", `${path}/status`, { status: "CONFIRMED" })).status, 422);
  const row = await prisma.appointment.findUniqueOrThrow({ where: { id: visit.id } });
  assert.deepEqual(
    [row.status, row.cancellationReason, row.doctorNotes],
    ["CANCELLED", "travel", "allergic"]
  );
});

test("the schedule: rules, their slots, and blocking one", async () => {
  const { login } = mine;
  const created = await send(login, "POST", "rules", rule());
  assert.equal(created.status, 201, String(created.body.error));
  const id = String(created.body.id);
  const row = await prisma.availabilityRule.findUniqueOrThrow({ where: { id } });
  assert.equal(row.doctorId, mine.doctor.id);
  // Its slots were made with it.
  assert.equal((await send(login, "POST", `rules/${id}/slots`)).body.count, 0);

  const slot = await prisma.slot.findFirstOrThrow({ where: { ruleId: id } });
  assert.equal((await send(login, "POST", `slots/${slot.id}/toggle-blocked`)).status, 200);
  assert.ok((await prisma.slot.findUniqueOrThrow({ where: { id: slot.id } })).isBlocked);
  assert.equal((await send(login, "POST", `slots/${mine.slot.id}/toggle-blocked`)).status, 422);

  assert.equal((await send(login, "PATCH", `rules/${id}`, { isActive: false })).status, 200);
  assert.equal((await send(login, "DELETE", `rules/${id}`)).status, 200);
  assert.equal(await prisma.availabilityRule.count({ where: { id } }), 0);

  // A branch they don't work in, and one of another clinic.
  for (const branchId of [a.branchB.id, b.branchA.id]) {
    assert.equal((await send(login, "POST", "rules", { ...rule(), branchId })).status, 422);
  }
  assert.equal((await send(login, "POST", "rules", { ...rule(), slotDurationMin: 0 })).status, 400);
});

test("the profile: what is emptied is cleared, and specialties are the clinic's", async () => {
  const { login, doctor } = mine;
  const save = (values: object) =>
    send(login, "PUT", "profile", {
      fullName: "Dr New",
      phone: "",
      specialtyId: "",
      newSpecialtyName: "",
      bio: "",
      ...values,
    });
  assert.equal((await save({ bio: "about me", phone: "0100" })).status, 200);
  assert.equal((await save({ specialtyId: NEW_SPECIALTY, newSpecialtyName: "Skin" })).status, 200);
  const row = await prisma.doctor.findUniqueOrThrow({
    where: { id: doctor.id },
    include: { specialty: true },
  });
  assert.deepEqual(
    [row.fullName, row.phone, row.bio, row.specialty?.name, row.specialty?.clinicId],
    ["Dr New", null, null, "Skin", a.id]
  );
  const foreign = await prisma.specialty.create({ data: { clinicId: b.id, name: "Theirs" } });
  assert.equal((await save({ specialtyId: foreign.id })).status, 422);
  assert.equal((await save({ fullName: " " })).status, 400);
  // The other doctors of the clinic keep theirs.
  await makeBookableSlot(a);
  assert.equal(await prisma.doctor.count({ where: { clinicId: a.id, fullName: "Dr New" } }), 1);
});
