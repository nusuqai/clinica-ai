import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { prisma } from "../../lib/prisma";
import { assertTestDatabase, closeDb, makeClinic, type TestClinic } from "../../testing/db";
import { AccountTakenError, createAccount } from "./accounts";
import { getOrCreatePatientByPhone } from "./patients";

let a: TestClinic;
let b: TestClinic;
before(async () => {
  assertTestDatabase();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
});
after(closeDb);

test("one WhatsApp number is one patient per clinic, even for messages at once", async () => {
  const phone = `9665${String(Date.now() % 1e8).padStart(8, "0")}`;
  const at = (clinicId: string) => getOrCreatePatientByPhone({ clinicId, phone, name: "x" });
  const inA = await Promise.all([at(a.id), at(a.id), at(a.id)]);
  const inB = await at(b.id);
  assert.equal(new Set(inA.map((r) => r.profileId)).size, 1);
  assert.equal(inA.filter((r) => r.created).length, 1);
  assert.equal(inB.created, true);
  assert.notEqual(inB.profileId, inA[0].profileId);
});

test("a clinic can't have one email twice, whatever its case; two clinics can", async () => {
  const email = `Same-${Date.now()}@Example.com`;
  const create = (clinicId: string, address: string) =>
    createAccount(prisma, { clinicId, fullName: "x", email: address });
  await create(a.id, email);
  await create(b.id, email);
  await assert.rejects(create(a.id, email.toLowerCase()), AccountTakenError);
});

test("a clinic can't have one phone twice, and the error says it was the phone", async () => {
  const phone = `9665${String((Date.now() + 1) % 1e8).padStart(8, "0")}`;
  const create = (clinicId: string) => createAccount(prisma, { clinicId, fullName: "x", phone });
  await create(a.id);
  await create(b.id);
  const isPhone = (e: unknown) => e instanceof AccountTakenError && e.field === "phone";
  await assert.rejects(create(a.id), isPhone);
});
