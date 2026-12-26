import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import { makeBookableSlot, makeClinic, type TestClinic } from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
});
after(() => api.close());

test("a visitor sees the active doctors of the clinic whose site it is", async () => {
  const { doctor, service } = await makeBookableSlot(a);
  const gone = await makeBookableSlot(a);
  await prisma.doctor.update({ where: { id: gone.doctor.id }, data: { isActive: false } });
  await makeBookableSlot(b);

  const { status, body } = await api.call("site/doctors", { clinic: a });
  assert.equal(status, 200);
  const items = body.items as Record<string, unknown>[];
  assert.deepEqual(
    items.map((d) => d.id),
    [doctor.id]
  );
  assert.deepEqual(items[0].services, [service.name]);
  // Only what the page shows: nothing the clinic writes for itself or the assistant.
  assert.deepEqual(Object.keys(items[0]).sort(), [
    "_count",
    "expertiseAreas",
    "id",
    "profile",
    "qualifications",
    "services",
    "sex",
    "specialty",
    "specialtyId",
    "title",
  ]);
  const none = await api.call("site/doctors?query=nobody", { clinic: a });
  assert.deepEqual(none.body.items, []);
  assert.equal((await api.call("site/doctors?specialtyId=x", { clinic: a })).status, 400);
  assert.equal((await api.call("site/doctors")).status, 404);
});

test("who provides a service", async () => {
  const { doctor, service } = await makeBookableSlot(a);
  const path = `site/services/${service.id}/providers`;
  const { body } = await api.call(path, { clinic: a });
  assert.deepEqual(Object.values(body), [
    { id: doctor.id, name: "د. Dr", specialty: "", branches: ["A"] },
  ]);
  assert.deepEqual((await api.call(path, { clinic: b })).body, []);
});
