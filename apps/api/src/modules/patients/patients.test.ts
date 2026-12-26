import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeMember, type TestClinic } from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let staff: string;
const phone = String(201_100_000_000 + (Date.now() % 1_000_000_000));

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  staff = (await makeMember(a.id, { role: "STAFF", permissions: ["patients"] })).id;
});
after(() => api.close());

const send = (user: string, method: string, path: string, body?: unknown, clinic = a) =>
  api.call(path, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

test("patients are added once per clinic, by phone", async () => {
  const patient = { fullName: "Mona", phone: `+${phone}`, email: "" };
  const made = await send(staff, "POST", "patients", patient);
  assert.deepEqual([made.status, made.body.linked], [201, false]);
  const id = made.body.patientId;

  // Already here: the answer says who, so the page can link to them.
  const again = await send(staff, "POST", "patients", patient);
  assert.equal(again.status, 422);
  assert.deepEqual(again.body.details, { existingPatientId: id });
  assert.equal(typeof again.body.error, "string");

  const elsewhere = (await makeMember(b.id, { role: "ADMIN" })).id;
  const there = await send(elsewhere, "POST", "patients", patient, b);
  assert.equal(there.status, 201);
  assert.notEqual(there.body.patientId, id);

  const bad = [{ phone }, { ...patient, phone: "12" }, { ...patient, email: "nope" }];
  for (const body of bad) assert.equal((await send(staff, "POST", "patients", body)).status, 400);
});

test("only this clinic's patients can be edited, never its team", async () => {
  const patient = (await makeMember(a.id, { role: "PATIENT" })).id;
  const colleague = (await makeMember(a.id, { role: "ADMIN" })).id;
  const stranger = (await makeMember(b.id, { role: "PATIENT" })).id;
  const profile = { fullName: "Renamed", phone: "" };
  assert.equal((await send(staff, "PUT", `patients/${patient}`, profile)).status, 200);
  const saved = await prisma.profile.findUniqueOrThrow({ where: { id: patient } });
  assert.deepEqual([saved.fullName, saved.phone], ["Renamed", null]);
  for (const id of [colleague, stranger]) {
    assert.equal((await send(staff, "PUT", `patients/${id}`, profile)).status, 422);
    const email = { email: "taken@example.com" };
    assert.equal((await send(staff, "PUT", `patients/${id}/email`, email)).status, 422);
    const user = await prisma.user.findUniqueOrThrow({ where: { id } });
    assert.equal(user.email, null);
  }
  const outsider = (await makeMember(a.id, { role: "STAFF", permissions: ["doctors"] })).id;
  assert.equal((await send(outsider, "PUT", `patients/${patient}`, profile)).status, 403);
});

test("the booking picker finds this clinic's patients, and gives no more than it needs", async () => {
  const name = `Zeinab ${Date.now()}`;
  for (const clinic of [a, b]) {
    const { id } = await makeMember(clinic.id, { role: "PATIENT" });
    await prisma.profile.update({ where: { id }, data: { fullName: name } });
  }
  const booker = (await makeMember(a.id, { role: "STAFF", permissions: ["appointments"] })).id;
  const path = `patients/search?query=${encodeURIComponent(name)}`;
  const found = Object.values((await send(booker, "GET", path)).body) as object[];
  assert.equal(found.length, 1);
  assert.deepEqual(Object.keys(found[0]).sort(), ["fullName", "id", "phone"]);
  assert.equal((await send(staff, "GET", path)).status, 403);
  assert.deepEqual((await send(booker, "GET", "patients/search?query=")).body, []);
});
