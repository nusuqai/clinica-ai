import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import {
  makeBookableSlot,
  makeClinic,
  makeMember,
  type TestClinic,
} from "@clinica/core/testing/db";
import { startFakeS3 } from "@clinica/core/testing/s3";
import { startTestApi, type TestApi } from "../../testing/api";
import { outside } from "../../testing/outside-world";
import { newPhone } from "../../testing/whatsapp";

let api: TestApi;
let s3: Awaited<ReturnType<typeof startFakeS3>>;
let a: TestClinic;
let b: TestClinic;
let admin: string;
/** Holds `operations`, in branch A only. */
let limited: string;
let outsider: string;
let patient: string;
const defaults = { ...outside };

before(async () => {
  s3 = await startFakeS3();
  Object.assign(process.env, s3.env());
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  const branchIds = [a.branchA.id];
  limited = (await makeMember(a.id, { role: "STAFF", permissions: ["operations"], branchIds })).id;
  outsider = (await makeMember(b.id, { role: "ADMIN" })).id;
  patient = (await makeMember(a.id, { role: "PATIENT" })).id;
});
beforeEach(() => {
  Object.assign(outside, defaults, { sent: [], prompts: [] });
});
after(async () => {
  await api.close();
  await s3.close();
});

const send = (user: string, method: string, path: string, body?: unknown, clinic = a) =>
  api.call(path, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

async function open(values: object = {}) {
  const body = { patientId: patient, name: "LASIK", ...values };
  const res = await send(admin, "POST", "operations", body);
  assert.equal(res.status, 201, String(res.body.error));
  return String(res.body.id);
}
const operation = (id: string) => prisma.operation.findUniqueOrThrow({ where: { id } });

test("opening a case: the creator is in charge, and everything is the clinic's own", async () => {
  const row = await operation(await open({ price: 5000, notes: " " }));
  assert.deepEqual(
    [row.clinicId, row.coordinatorId, row.status, row.notes],
    [a.id, admin, "PREPARING", null]
  );
  const platformAdmin = await prisma.profile.create({
    data: { fullName: "platform", isPlatformAdmin: true, user: { create: {} } },
  });
  const byPlatform = await send(platformAdmin.id, "POST", "operations", {
    patientId: patient,
    name: "x",
  });
  assert.equal(byPlatform.status, 201, String(byPlatform.body.error));
  assert.equal((await operation(String(byPlatform.body.id))).coordinatorId, null);

  const stranger = (await makeMember(b.id, { role: "PATIENT" })).id;
  const { doctor } = await makeBookableSlot(b);
  const attempt = async (user: string, values: object) =>
    (await send(user, "POST", "operations", { patientId: patient, name: "x", ...values })).status;
  assert.equal(await attempt(admin, { patientId: stranger }), 422);
  assert.equal(await attempt(admin, { doctorId: doctor.id }), 422);
  assert.equal(await attempt(limited, { branchId: a.branchB.id }), 422);
  assert.equal(await attempt(admin, { price: -1 }), 400);
  assert.equal(await attempt(admin, { patientId: "x" }), 400);
  const reader = await makeMember(a.id, { role: "STAFF", permissions: ["appointments"] });
  for (const user of [reader.id, patient]) assert.equal(await attempt(user, {}), 403);
});

test("an edit changes what was sent, and clears what is null", async () => {
  const id = await open({ price: 100, notes: "keep" });
  assert.equal((await send(limited, "PATCH", `operations/${id}`, { price: null })).status, 200);
  const row = await operation(id);
  assert.deepEqual([row.price, row.notes, row.name], [null, "keep", "LASIK"]);
  assert.equal((await send(admin, "PATCH", `operations/${id}`, { durationMin: 2 })).status, 400);
});

test("a time that clashes is saved with a warning, and frees or holds the day", async () => {
  const { doctor, slot } = await makeBookableSlot(a);
  const id = await open({ doctorId: doctor.id });
  const time = { date: slot.date.toISOString().slice(0, 10), startTime: "10:00", durationMin: 60 };
  const query = new URLSearchParams({ ...time, durationMin: "60" });
  const preview = () => send(admin, "GET", `operations/${id}/schedule-conflicts?${query}`);
  assert.deepEqual((await preview()).body, { conflicts: [] });

  const other = await open({ doctorId: doctor.id });
  assert.equal((await send(admin, "PUT", `operations/${other}/schedule`, time)).status, 200);
  const isBlocked = async () =>
    (await prisma.slot.findUniqueOrThrow({ where: { id: slot.id } })).isBlocked;
  assert.equal(await isBlocked(), true);
  assert.equal(((await preview()).body.conflicts as string[]).length, 1);
  const saved = await send(admin, "PUT", `operations/${id}/schedule`, time);
  assert.equal(saved.status, 200);
  assert.equal((saved.body.conflicts as string[]).length, 1);

  for (const x of [id, other]) {
    const res = await send(admin, "PUT", `operations/${x}/status`, { status: "CANCELLED" });
    assert.equal(res.status, 200);
  }
  assert.equal(await isBlocked(), false);
  assert.equal(
    (await send(admin, "PUT", `operations/${id}/status`, { status: "DONE" })).status,
    422
  );
  for (const wrong of [{ date: "2026-02-31" }, { startTime: "99:99" }]) {
    const res = await send(admin, "PUT", `operations/${id}/schedule`, { ...time, ...wrong });
    assert.equal(res.status, 400);
  }
});

test("the checklist and payments", async () => {
  const id = await open();
  assert.equal(
    (await send(limited, "POST", `operations/${id}/checklist`, { labels: ["CBC", " "] })).status,
    201
  );
  const item = await prisma.operationChecklistItem.findFirstOrThrow({ where: { operationId: id } });
  assert.equal(
    (await send(limited, "PUT", `operation-checklist/${item.id}`, { done: true })).status,
    200
  );
  const done = await prisma.operationChecklistItem.findUniqueOrThrow({ where: { id: item.id } });
  assert.equal(done.doneById, limited);
  assert.equal((await send(limited, "DELETE", `operation-checklist/${item.id}`)).status, 200);

  const pay = (body: object) => send(limited, "POST", `operations/${id}/payments`, body);
  assert.equal((await pay({ amount: 0 })).status, 400);
  assert.equal((await pay({ amount: 250.5, method: "cash", paidAt: "2026-05-04" })).status, 201);
  const payment = await prisma.operationPayment.findFirstOrThrow({ where: { operationId: id } });
  assert.deepEqual(
    [Number(payment.amount), payment.paidAt.toISOString()],
    [250.5, "2026-05-04T12:00:00.000Z"]
  );
  assert.equal((await send(limited, "DELETE", `operation-payments/${payment.id}`)).status, 200);
});

const PDF = { fileName: "scan.pdf", mimeType: "application/pdf", size: 5 };

async function attach(id: string) {
  const slot = await send(admin, "POST", `operations/${id}/attachments/upload`, PDF);
  assert.equal(slot.status, 200, String(slot.body.error));
  const { url, path, contentType } = slot.body as Record<string, string>;
  const headers = { "content-type": contentType };
  assert.equal((await fetch(url, { method: "PUT", body: "hello", headers })).status, 200);
  const file = { path, fileName: "scan.pdf", contentType };
  const saved = await send(admin, "POST", `operations/${id}/attachments`, file);
  assert.equal(saved.status, 201, String(saved.body.error));
  return { fileId: String(saved.body.id), file };
}

test("a file is uploaded, opened by the team only, and deleted", async () => {
  const id = await open();
  const { fileId, file } = await attach(id);
  const res = await api.open(`operation-attachments/${fileId}`, { user: limited, clinic: a });
  res.resume();
  assert.equal(res.statusCode, 302);
  assert.equal(await (await fetch(res.headers.location!)).text(), "hello");
  assert.equal((await send(patient, "GET", `operation-attachments/${fileId}`)).status, 403);

  const other = await open();
  const stolen = await send(admin, "POST", `operations/${other}/attachments`, file);
  assert.equal(stolen.status, 422);
  const sheet = { ...PDF, mimeType: "text/csv" };
  assert.equal(
    (await send(admin, "POST", `operations/${id}/attachments/upload`, sheet)).status,
    422
  );
  assert.equal((await send(limited, "DELETE", `operation-attachments/${fileId}`)).status, 200);
  assert.ok(!s3.objects.has(`patient-media/${file.path}`));
});

test("a message is previewed, then sent into the patient's conversation", async () => {
  const id = await open({ name: "Cataract" });
  const path = `operations/${id}/message`;
  assert.equal((await send(admin, "GET", `${path}?kind=details`)).status, 422, "no date yet");
  assert.equal((await send(admin, "GET", `${path}?kind=spam`)).status, 400);
  await send(admin, "PATCH", `operations/${id}`, { preOpInstructions: "Fast for 8 hours" });
  const preview = await send(admin, "GET", `${path}?kind=preop`);
  assert.match(String(preview.body.text), /Fast for 8 hours/);

  const text = { kind: "custom", text: "See you on Sunday" };
  assert.equal((await send(admin, "POST", path, text)).status, 422, "no phone number");
  await prisma.profile.update({ where: { id: patient }, data: { phone: newPhone() } });
  await prisma.whatsappConfig.create({
    data: {
      clinicId: a.id,
      provider: "EVOLUTION",
      evolutionInstanceName: `wa-${randomUUID()}`,
      webhookToken: randomUUID(),
    },
  });
  outside.sendWorks = () => false;
  const failed = await send(admin, "POST", path, text);
  assert.deepEqual([failed.status, failed.body.error], [422, "تعذّر إرسال الرسالة عبر واتساب"]);
  outside.sendWorks = () => true;
  const sent = await send(admin, "POST", path, text);
  assert.equal(sent.status, 200, String(sent.body.error));
  const message = await prisma.message.findFirstOrThrow({
    where: { clinicId: a.id, content: text.text },
  });
  assert.deepEqual([message.senderType, message.senderId], ["ADMIN", admin]);
});

test("another branch's or clinic's case isn't there", async () => {
  const id = await open({ branchId: a.branchB.id });
  const { fileId, file } = await attach(id);
  await send(admin, "POST", `operations/${id}/checklist`, { labels: ["CBC"] });
  await send(admin, "POST", `operations/${id}/payments`, { amount: 5 });
  const where = { operationId: id };
  const [item, payment] = await Promise.all([
    prisma.operationChecklistItem.findFirstOrThrow({ where }),
    prisma.operationPayment.findFirstOrThrow({ where }),
  ]);
  const time = { date: inDays(3), startTime: "10:00" };
  const calls: [string, string, unknown, number][] = [
    ["PATCH", `operations/${id}`, { name: "x" }, 404],
    ["PUT", `operations/${id}/status`, { status: "CANCELLED" }, 404],
    ["PUT", `operations/${id}/schedule`, time, 404],
    ["GET", `operations/${id}/schedule-conflicts?${new URLSearchParams(time)}`, undefined, 404],
    ["GET", `operations/${id}/message?kind=preop`, undefined, 404],
    ["POST", `operations/${id}/message`, { kind: "custom", text: "x" }, 404],
    ["POST", `operations/${id}/checklist`, { labels: ["x"] }, 404],
    ["POST", `operations/${id}/payments`, { amount: 1 }, 404],
    ["POST", `operations/${id}/attachments/upload`, PDF, 404],
    ["POST", `operations/${id}/attachments`, file, 404],
    ["GET", `operation-attachments/${fileId}`, undefined, 404],
    ["PUT", `operation-checklist/${item.id}`, { done: true }, 422],
    ["DELETE", `operation-checklist/${item.id}`, undefined, 422],
    ["DELETE", `operation-payments/${payment.id}`, undefined, 422],
    ["DELETE", `operation-attachments/${fileId}`, undefined, 422],
  ];
  for (const [method, path, body, status] of calls) {
    assert.equal((await send(limited, method, path, body)).status, status, `${method} ${path}`);
    assert.equal((await send(outsider, method, path, body, b)).status, status, `b: ${path}`);
  }
  assert.deepEqual(
    [(await operation(id)).name, (await operation(id)).status],
    ["LASIK", "PREPARING"]
  );
  assert.equal(await prisma.operationAttachment.count({ where }), 1);
});
