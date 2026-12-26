import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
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
const staff = async (permissions: string[], branchIds?: string[]) =>
  (await makeMember(a.id, { role: "STAFF", permissions, branchIds })).id;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
});
after(() => api.close());

const send = (user: string, method: string, path: string, body?: unknown, clinic = a) =>
  api.call(path, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

test("each area opens only with its own permission", async () => {
  const id = randomUUID();
  const routes: [string, string, string][] = [
    ["services", "DELETE", `catalog/services/${id}`],
    ["services", "DELETE", `catalog/packages/${id}`],
    ["offers", "DELETE", `offers/${id}`],
    ["patient_packages", "POST", `patient-packages/${id}/confirm-payment`],
  ];
  for (const [permission, method, path] of routes) {
    const holder = await staff([permission]);
    const others = ["services", "offers", "patient_packages", "messages"].filter(
      (p) => p !== permission
    );
    // Let in, and told there is no such row.
    assert.equal((await send(holder, method, path)).status, 422, path);
    assert.equal((await send(await staff(others), method, path)).status, 403, path);
    assert.equal((await send(holder, method, path, undefined, b)).status, 403, path);
    assert.equal((await api.call(path, { method, clinic: a })).status, 401, path);
  }
});

test("categories: created, renamed, ordered and deleted, with the reason when refused", async () => {
  const make = async (name: string) =>
    (await send(admin, "POST", "catalog/categories", { name })).body.id as string;
  const [x, y] = [await make("X"), await make("Y")];
  const again = await send(admin, "POST", "catalog/categories", { name: "x" });
  assert.equal(again.status, 422);
  assert.equal(again.body.error, "هذا التصنيف موجود بالفعل.");
  assert.equal((await send(admin, "POST", "catalog/categories", {})).status, 400);

  assert.equal((await send(admin, "PUT", "catalog/categories/order", { ids: [y, x] })).status, 200);
  await send(admin, "PATCH", `catalog/categories/${x}`, { name: "Z", isActive: false });
  const rows = await prisma.category.findMany({
    where: { clinicId: a.id },
    orderBy: { sortOrder: "asc" },
  });
  assert.deepEqual(
    rows.map((c) => [c.id, c.name, c.isActive]),
    [
      [y, "Y", true],
      [x, "Z", false],
    ]
  );
  assert.equal((await send(admin, "DELETE", `catalog/categories/${x}`)).status, 200);
  assert.equal((await send(admin, "DELETE", "catalog/categories/nonsense")).status, 404);
});

test("another clinic's rows can't be touched, even by an admin", async () => {
  const theirs = await makeBookableSlot(b);
  const category = await prisma.category.findFirstOrThrow({ where: { clinicId: b.id } });
  const attempts = [
    send(admin, "PATCH", `catalog/categories/${category.id}`, { name: "taken" }),
    send(admin, "PATCH", `catalog/services/${theirs.service.id}`, { isActive: false }),
    send(admin, "DELETE", `catalog/services/${theirs.service.id}`),
    send(admin, "PUT", `catalog/doctors/${theirs.doctor.id}/services`, []),
  ];
  for (const res of await Promise.all(attempts)) assert.ok([404, 422].includes(res.status));
  const service = await prisma.service.findUniqueOrThrow({ where: { id: theirs.service.id } });
  assert.equal(service.isActive, true);
  assert.equal(
    (await prisma.category.findUniqueOrThrow({ where: { id: category.id } })).name,
    category.name
  );
});

test("staff limited to a branch change neither shared categories nor other branches", async () => {
  const limited = await staff(["services", "patient_packages"], [a.branchA.id]);
  const res = await send(limited, "POST", "catalog/categories", { name: "mine" });
  assert.equal(res.status, 403);
  assert.match(res.body.error as string, /كل الفروع/);
  assert.equal((await send(limited, "POST", "catalog/template", { key: "dental" })).status, 403);

  const elsewhere = await makeBookableSlot(a, a.branchB.id);
  const path = `catalog/services/${elsewhere.service.id}`;
  assert.equal((await send(limited, "PATCH", path, { isActive: false })).status, 422);
  const doctor = `catalog/doctors/${elsewhere.doctor.id}/services`;
  assert.equal((await send(limited, "PUT", doctor, [])).status, 404);
  const quote = `patient-packages/quote?packageId=${randomUUID()}&branchId=${a.branchB.id}`;
  assert.equal((await send(limited, "GET", quote)).status, 404);
});

test("a package is sold, paid and cancelled, and says whose it is", async () => {
  const { service } = await makeBookableSlot(a);
  const created = await prisma.package.create({
    data: {
      clinicId: a.id,
      categoryId: service.categoryId,
      name: "Pack",
      price: 500,
      validityDays: 30,
      isActive: true,
      allBranches: true,
      items: {
        create: {
          creditType: "SESSIONS",
          quantity: 5,
          services: { create: { serviceId: service.id } },
        },
      },
    },
  });
  const quote = await send(
    admin,
    "GET",
    `patient-packages/quote?packageId=${created.id}&branchId=${a.branchA.id}`
  );
  assert.deepEqual([quote.status, quote.body.price], [200, 500]);

  const patientId = (await makeMember(a.id, { role: "PATIENT" })).id;
  const stranger = (await makeMember(b.id, { role: "PATIENT" })).id;
  const sale = { packageId: created.id, branchId: a.branchA.id, paid: false };
  assert.equal(
    (await send(admin, "POST", "patient-packages", { ...sale, patientId: stranger })).status,
    404
  );
  const limited = await staff(["patient_packages"], [a.branchB.id]);
  assert.equal(
    (await send(limited, "POST", "patient-packages", { ...sale, patientId })).status,
    403
  );
  const sold = await send(admin, "POST", "patient-packages", { ...sale, patientId });
  assert.deepEqual([sold.status, sold.body.patientId], [201, patientId]);

  const { id, balances } = await prisma.patientPackage.findFirstOrThrow({
    where: { patientId },
    include: { balances: true },
  });
  assert.equal((await send(limited, "POST", `patient-packages/${id}/confirm-payment`)).status, 422);
  const steps: [string, object?][] = [
    [`${id}/confirm-payment`],
    ["adjust", { balanceId: balances[0].id, delta: 1, note: "gift" }],
    ["cancel", { patientPackageId: id, note: "moved" }],
  ];
  for (const [step, body] of steps) {
    const res = await send(admin, "POST", `patient-packages/${step}`, body);
    assert.deepEqual([res.status, res.body.patientId], [200, patientId], step);
  }
  const after = await prisma.patientPackage.findUniqueOrThrow({ where: { id } });
  assert.deepEqual([after.paymentStatus, after.status], ["PAID", "CANCELLED"]);
});
