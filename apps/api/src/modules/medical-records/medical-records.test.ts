import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import type { AppointmentStatus } from "@prisma/client";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeDoctorVisit, makeMember, type TestClinic } from "@clinica/core/testing/db";
import { startFakeS3 } from "@clinica/core/testing/s3";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let s3: Awaited<ReturnType<typeof startFakeS3>>;
let a: TestClinic;
let b: TestClinic;
/** Holds `medical_records`. */
let keeper: string;
/** Holds `appointments`, in branch A only. */
let desk: string;
let outsider: string;

before(async () => {
  s3 = await startFakeS3();
  Object.assign(process.env, s3.env());
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  const staff = async (permissions: string[], branchIds?: string[]) =>
    (await makeMember(a.id, { role: "STAFF", permissions, branchIds })).id;
  keeper = await staff(["medical_records"]);
  desk = await staff(["appointments"], [a.branchA.id]);
  outsider = (await makeMember(b.id, { role: "ADMIN" })).id;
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
const record = (values: object = {}) => ({
  visitDate: "2026-05-04",
  followUpDate: "",
  chiefComplaint: "",
  diagnosis: "flu",
  clinicalNotes: "",
  procedures: [{ kind: "EXAMINATION", name: "exam", cost: "99.5", note: "" }],
  prescriptions: [
    { drugName: "", dose: "", frequency: "", durationDays: "", instructions: "" },
    { drugName: "Panadol", dose: "", frequency: "", durationDays: "3", instructions: "" },
  ],
  ...values,
});
const setStatus = (id: string, status: AppointmentStatus) =>
  prisma.appointment.update({ where: { id }, data: { status } });

// ─── Records ──────────────────────────────────────────────────────────────────

test("a doctor records their own visit, which completes it", async () => {
  const { login, visit, patient, doctor } = await makeDoctorVisit(a);
  const path = `appointments/${visit.id}/record`;
  assert.deepEqual((await send(login, "GET", path)).body, { record: null });
  const created = await send(login, "POST", path, record());
  assert.equal(created.status, 201, String(created.body.error));
  const found = (await send(login, "GET", path)).body.record as Record<string, never>;
  assert.equal(found.visitDate, "2026-05-04T00:00:00.000Z");
  assert.equal(found.followUpDate, null);
  assert.deepEqual(
    (found.prescriptions as { drugName: string; durationDays: number }[]).map((p) => [
      p.drugName,
      p.durationDays,
    ]),
    [["Panadol", 3]]
  );
  const row = await prisma.treatmentRecord.findUniqueOrThrow({
    where: { id: String(created.body.id) },
    include: { appointment: true },
  });
  assert.deepEqual([row.patientId, row.doctorId, row.clinicId], [patient.id, doctor.id, a.id]);
  assert.equal(row.appointment?.status, "COMPLETED");
  assert.equal((await send(login, "POST", path, record())).status, 422, "one per visit");
});

test("a visit saved twice at once gets one record", async () => {
  const { login, visit } = await makeDoctorVisit(a);
  const path = `appointments/${visit.id}/record`;
  const results = await Promise.all([1, 2, 3].map(() => send(login, "POST", path, record())));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 422, 422]);
  for (const r of results.filter((x) => x.status === 422)) {
    assert.match(String(r.body.error), /سجل علاجي لهذه الزيارة/);
  }
});

test("the team records a completed visit only, for its doctor", async () => {
  const { visit, doctor } = await makeDoctorVisit(a);
  const path = `appointments/${visit.id}/record`;
  assert.equal((await send(keeper, "POST", path, record())).status, 422);
  await setStatus(visit.id, "COMPLETED");
  const { status, body } = await send(keeper, "POST", path, record());
  assert.equal(status, 201);
  const row = await prisma.treatmentRecord.findUniqueOrThrow({ where: { id: String(body.id) } });
  assert.deepEqual([row.doctorId, row.createdById], [doctor.id, keeper]);
});

test("no one else reads or writes a visit's record", async () => {
  const { login, visit, patient } = await makeDoctorVisit(a);
  const colleague = (await makeDoctorVisit(a)).login;
  const path = `appointments/${visit.id}/record`;
  const id = String((await send(login, "POST", path, record())).body.id);
  for (const user of [desk, patient.id, colleague]) {
    assert.equal((await send(user, "GET", path)).status, 403);
    assert.equal((await send(user, "POST", path, record())).status, 403);
    assert.equal((await send(user, "PUT", `medical-records/${id}`, record())).status, 403);
  }
  assert.equal((await send(outsider, "GET", path, undefined, b)).status, 404);
  assert.equal((await send(outsider, "PUT", `medical-records/${id}`, record(), b)).status, 404);
  assert.equal(
    (await send(outsider, "GET", `medical-records/${id}/revisions`, undefined, b)).status,
    404
  );
});

test("an edit keeps the version before it", async () => {
  const { login, visit, patient } = await makeDoctorVisit(a);
  const created = await send(login, "POST", `appointments/${visit.id}/record`, record());
  const path = `medical-records/${created.body.id}`;
  assert.equal((await send(login, "PUT", path, record({ diagnosis: "cold" }))).status, 200);
  assert.equal((await send(keeper, "PUT", path, record({ diagnosis: "covid" }))).status, 200);
  // The patient reads their own history too.
  for (const user of [login, keeper, patient.id]) {
    const { status, body } = await send(user, "GET", `${path}/revisions`);
    assert.equal(status, 200);
    const versions = Object.values(body) as unknown as { snapshot: { diagnosis: string } }[];
    assert.deepEqual(
      versions.map((v) => v.snapshot.diagnosis),
      ["flu", "cold"]
    );
  }
  assert.equal((await send(desk, "GET", `${path}/revisions`)).status, 403);
});

test("a record that isn't filled in properly is refused", async () => {
  const { login, visit } = await makeDoctorVisit(a);
  const save = async (values: object) =>
    (await send(login, "POST", `appointments/${visit.id}/record`, record(values))).status;
  assert.equal(await save({ visitDate: "2026-02-31" }), 400);
  assert.equal(await save({ visitDate: "" }), 400);
  assert.equal(await save({ followUpDate: "2026-05-01" }), 400, "before the visit");
  assert.equal(
    await save({ procedures: [{ kind: "EXAMINATION", name: "x", cost: "-5", note: "" }] }),
    400
  );
  assert.equal(await save({ diagnosis: " ", procedures: [], prescriptions: [] }), 422, "empty");
  assert.equal(await prisma.treatmentRecord.count({ where: { appointmentId: visit.id } }), 0);
});

// ─── Files ────────────────────────────────────────────────────────────────────

const PDF = { fileName: "scan.pdf", mimeType: "application/pdf", size: 5 };

async function attach(user: string, visitId: string) {
  const path = `appointments/${visitId}/attachments`;
  const slot = await send(user, "POST", `${path}/upload`, PDF);
  assert.equal(slot.status, 200, String(slot.body.error));
  const target = slot.body as Record<string, string>;
  const file = { path: target.path, fileName: "a/b scan.pdf", contentType: "application/pdf" };
  assert.equal((await send(user, "POST", path, file)).status, 422, "not uploaded yet");
  const headers = { "content-type": target.contentType };
  const put = await fetch(target.url, { method: "PUT", body: "hello", headers });
  assert.equal(put.status, 200);
  const saved = await send(user, "POST", path, file);
  assert.equal(saved.status, 201, String(saved.body.error));
  return { id: String(saved.body.id), file };
}

test("a file is uploaded, opened, renamed and deleted", async () => {
  const { login, visit, patient } = await makeDoctorVisit(a);
  const { id, file } = await attach(login, visit.id);
  const row = () => prisma.appointmentAttachment.findUnique({ where: { id } });
  assert.deepEqual([(await row())?.fileName, (await row())?.size], ["a b scan.pdf", 5]);

  const colleague = (await makeDoctorVisit(a)).login;
  for (const [user, status] of [
    [login, 302],
    [keeper, 302],
    [patient.id, 302],
    [desk, 403],
    [colleague, 403],
  ] as const) {
    const res = await api.open(`attachments/${id}`, { user, clinic: a });
    res.resume();
    assert.equal(res.statusCode, status);
    if (status === 302) assert.equal(await (await fetch(res.headers.location!)).text(), "hello");
  }
  assert.equal((await send(outsider, "GET", `attachments/${id}`, undefined, b)).status, 404);
  assert.equal((await api.call(`attachments/${id}`, { clinic: a })).status, 401);

  for (const user of [patient.id, desk, colleague]) {
    assert.equal((await send(user, "PATCH", `attachments/${id}`, { fileName: "x" })).status, 403);
    assert.equal((await send(user, "DELETE", `attachments/${id}`)).status, 403);
  }
  // The extension comes back when it was left out.
  assert.equal(
    (await send(login, "PATCH", `attachments/${id}`, { fileName: "blood" })).status,
    200
  );
  assert.equal((await row())?.fileName, "blood.pdf");
  assert.equal((await send(login, "PATCH", `attachments/${id}`, { fileName: " / " })).status, 422);

  assert.equal((await send(keeper, "DELETE", `attachments/${id}`)).status, 200);
  assert.equal(await row(), null);
  assert.ok(!s3.objects.has(`patient-media/${file.path}`));
});

test("only this visit's own uploads are recorded, and only files we take", async () => {
  const { login, visit } = await makeDoctorVisit(a);
  const other = await makeDoctorVisit(a);
  const { file } = await attach(other.login, other.visit.id);
  const path = `appointments/${visit.id}/attachments`;
  const name = file.path.split("/").at(-1);
  for (const stolen of [
    file.path,
    `${a.id}/appointments/${visit.id}/../${other.visit.id}/${name}`,
    `${a.id}/appointments/${visit.id}/`,
  ]) {
    assert.equal((await send(login, "POST", path, { ...file, path: stolen })).status, 422, stolen);
  }
  for (const wrong of [
    { mimeType: "text/html" },
    { size: 0 },
    { size: 1.5 },
    { size: 26 * 1024 * 1024 },
  ]) {
    assert.equal((await send(login, "POST", `${path}/upload`, { ...PDF, ...wrong })).status, 422);
  }
  assert.equal((await send(login, "POST", `${path}/upload`, {})).status, 400);
  assert.equal((await send(other.login, "POST", `${path}/upload`, PDF)).status, 403);
  assert.equal((await send(other.patient.id, "POST", `${path}/upload`, PDF)).status, 403);
  assert.equal(await prisma.appointmentAttachment.count({ where: { appointmentId: visit.id } }), 0);
});

// ─── Finishing a visit ────────────────────────────────────────────────────────

test("a visit is finished by its doctor or the desk of its branch", async () => {
  const done = { lines: [], add: [], confirmPaymentFor: [] };
  const own = await makeDoctorVisit(a);
  const hidden = await makeDoctorVisit(a, a.branchB.id);
  const path = `appointments/${own.visit.id}/completion`;

  assert.equal((await send(keeper, "GET", path)).status, 403);
  assert.equal((await send(own.patient.id, "GET", path)).status, 403);
  assert.equal((await send(hidden.login, "GET", path)).status, 404);
  assert.equal((await send(outsider, "POST", path, done, b)).status, 404);
  const other = `appointments/${hidden.visit.id}/completion`;
  assert.equal((await send(desk, "GET", other)).status, 404);
  assert.equal((await send(desk, "POST", other, done)).status, 404);

  const draft = await send(own.login, "GET", path);
  assert.equal(draft.status, 200);
  assert.equal((draft.body.lines as unknown[]).length, 1);
  assert.equal((await send(own.login, "POST", path, { lines: "x" })).status, 400);
  const [line] = own.visit.items;
  const removed = { ...done, lines: [{ itemId: line.id, remove: true }] };
  assert.equal((await send(own.login, "POST", path, removed)).status, 422, "nothing left");
  const res = await send(own.login, "POST", path, done);
  assert.deepEqual([res.status, res.body.finalTotal], [200, 200]);
  const row = await prisma.appointment.findUniqueOrThrow({ where: { id: own.visit.id } });
  assert.equal(row.status, "COMPLETED");
  assert.equal((await send(own.login, "POST", path, done)).status, 422, "already finished");

  const theirs = await makeDoctorVisit(a);
  const atDesk = `appointments/${theirs.visit.id}/completion`;
  assert.equal((await send(desk, "POST", atDesk, done)).status, 200);
  assert.equal((await send(desk, "GET", `appointments/${randomUUID()}/completion`)).status, 404);
});
