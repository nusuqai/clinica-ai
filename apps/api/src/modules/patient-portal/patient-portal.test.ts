import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import {
  makeBookableSlot,
  makeClinic,
  makeDoctorVisit,
  makeHealthQuestion,
  makeMember,
  makeQueueDay,
  type TestClinic,
} from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
});
after(() => api.close());

const send = (user: string, method: string, path: string, body?: unknown, clinic = a) =>
  api.call(`my/${path}`, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const newPatient = async (clinic = a) => (await makeMember(clinic.id, { role: "PATIENT" })).id;
const items = (body: Record<string, unknown>) => body.items as Record<string, unknown>[];

test("only for a patient of this clinic", async () => {
  const admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  for (const user of [admin, await newPatient(b)]) {
    assert.equal((await send(user, "GET", "visits")).status, 403);
    assert.equal((await send(user, "PUT", "profile", { fullName: "X", phone: "" })).status, 403);
  }
  assert.equal((await api.call("my/records", { clinic: a })).status, 401);
});

test("a phone number is saved in the form the clinic looks it up by", async () => {
  const [me, other] = [await newPatient(), await newPatient()];
  const tail = String(Date.now() % 100_000_000).padStart(8, "0");
  const save = (user: string, phone: string) =>
    send(user, "PUT", "profile", { fullName: " Mona ", phone });
  assert.equal((await save(me, `010${tail}`)).status, 200);
  const row = await prisma.profile.findUniqueOrThrow({ where: { id: me } });
  assert.deepEqual([row.fullName, row.phone], ["Mona", `2010${tail}`]);

  const taken = await save(other, `+20 10${tail}`);
  assert.deepEqual([taken.status, taken.body.error], [422, "رقم الهاتف مستخدم من قبل مريض آخر"]);
  assert.equal((await save(me, "12")).status, 400);
  assert.equal((await save(me, "")).status, 200);
});

test("booking a time: once the health questions are answered, and only once", async () => {
  const clinic = await makeClinic();
  const { slot, service } = await makeBookableSlot(clinic);
  const question = await makeHealthQuestion(clinic.id, { required: true });
  const hidden = await makeHealthQuestion(clinic.id, { required: true, audience: "STAFF" });
  const me = await newPatient(clinic);
  const call = (method: string, path: string, body?: unknown, user = me) =>
    send(user, method, path, body, clinic);
  const booking = { slotId: slot.id, notes: "first visit", items: [{ serviceId: service.id }] };

  const ask = (await call("GET", "booking-questions")).body;
  assert.deepEqual([ask.required, ask.missingIds], [true, [question.id]]);
  assert.deepEqual(
    (ask.questions as { id: string }[]).map((q) => q.id),
    [question.id]
  );
  assert.equal((await call("POST", "appointments", booking)).status, 422);

  const answer = (id: string) => call("PUT", "health-answers", { answers: { [id]: "no" } });
  assert.equal((await answer(hidden.id)).status, 422);
  assert.equal((await answer(question.id)).status, 200);
  assert.equal((await call("GET", "booking-questions")).body.required, false);

  const booked = await call("POST", "appointments", booking);
  assert.equal(booked.status, 201);
  const row = await prisma.appointment.findUniqueOrThrow({
    where: { id: booked.body.id as string },
  });
  assert.deepEqual([row.patientId, row.status, row.patientNotes], [me, "PENDING", "first visit"]);

  const late = await newPatient(clinic);
  await call("PUT", "health-answers", { answers: { [question.id]: "no" } }, late);
  assert.equal((await call("POST", "appointments", booking, late)).status, 422);
  // Another clinic's slot isn't there at all.
  const abroad = await makeBookableSlot(b);
  const res = await call("POST", "appointments", { slotId: abroad.slot.id });
  assert.deepEqual([res.status, res.body.error], [422, "الموعد غير موجود"]);
  assert.equal((await call("POST", "appointments", { notes: "x" })).status, 400);
});

test("booking a day by numbers gives a number, until it is full", async () => {
  const { doctor, slot, service } = await makeBookableSlot(a);
  await makeQueueDay(a, doctor.id, 1);
  const date = slot.date.toISOString().slice(0, 10);
  const body = { doctorId: doctor.id, date, items: [{ serviceId: service.id }] };
  const first = await send(await newPatient(), "POST", "appointments", body);
  assert.deepEqual([first.status, first.body.mode, first.body.orderNumber], [201, "order", 1]);
  assert.equal((await send(await newPatient(), "POST", "appointments", body)).status, 422);
});

test("cancelling: their own visit, while it can be", async () => {
  const { visit, slot, patient } = await makeDoctorVisit(a);
  const path = `appointments/${visit.id}/cancel`;
  assert.equal((await send(await newPatient(), "POST", path)).status, 404);
  assert.equal((await send(patient.id, "POST", path)).status, 200);
  const freed = await prisma.slot.findUniqueOrThrow({ where: { id: slot.id } });
  assert.equal(freed.heldById, null);
  assert.equal((await send(patient.id, "POST", path)).status, 422);
});

test("the history holds their own finished visits and records", async () => {
  const [mine, theirs] = await Promise.all([makeDoctorVisit(a), makeDoctorVisit(a)]);
  for (const { visit, doctor, login, patient } of [mine, theirs]) {
    await prisma.appointment.update({ where: { id: visit.id }, data: { status: "COMPLETED" } });
    await prisma.treatmentRecord.create({
      data: {
        clinicId: a.id,
        appointmentId: visit.id,
        patientId: patient.id,
        doctorId: doctor.id,
        createdById: login,
        visitDate: mine.slot.date,
        diagnosis: "flu",
      },
    });
  }
  const me = mine.patient.id;
  const visits = items((await send(me, "GET", "visits")).body);
  assert.deepEqual(
    visits.map((v) => [v.id, v.hasRecord, v.slot, v.items]),
    [
      [
        mine.visit.id,
        true,
        { date: mine.slot.date.toISOString() },
        [{ serviceName: mine.service.name }],
      ],
    ]
  );
  const records = items((await send(me, "GET", "records?query=FLU")).body);
  assert.deepEqual(
    records.map((r) => r.appointmentId),
    [mine.visit.id]
  );
  for (const path of ["visits", "records"]) {
    const other = await send(me, "GET", `${path}?doctorId=${theirs.doctor.id}`);
    assert.deepEqual(items(other.body), []);
  }
  assert.deepEqual(items((await send(me, "GET", "visits?date=2020-01-01")).body), []);
});

test("a package they ask for waits to be paid", async () => {
  const { service } = await makeBookableSlot(a);
  const pack = await prisma.package.create({
    data: {
      clinicId: a.id,
      categoryId: service.categoryId,
      name: `pack ${service.id}`,
      price: 500,
      validityDays: 30,
      items: {
        create: {
          creditType: "SESSIONS",
          quantity: 5,
          services: { create: { serviceId: service.id } },
        },
      },
    },
  });
  const me = await newPatient();
  const ask = (branchId: string) => send(me, "POST", "packages", { packageId: pack.id, branchId });
  // In every branch, but only of this clinic.
  assert.equal((await ask(b.branchA.id)).status, 422);
  const res = await ask(a.branchA.id);
  assert.equal(res.status, 201);
  const row = await prisma.patientPackage.findUniqueOrThrow({
    where: { id: res.body.id as string },
  });
  assert.deepEqual([row.patientId, row.paymentStatus, Number(row.pricePaid)], [me, "UNPAID", 500]);
});
