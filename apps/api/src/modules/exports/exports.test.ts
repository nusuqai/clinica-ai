import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeDoctorVisit, makeMember, type TestClinic } from "@clinica/core/testing/db";
import { readWorkbook } from "@clinica/core/testing/xlsx";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let admin: string;
/** Holds `reports`, in branch A only. */
let limited: string;
let limitedMember: string;
let reader: string;
/** Tomorrow: the day of the visits. */
let day: string;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  const branchIds = [a.branchA.id];
  limited = (await makeMember(a.id, { role: "STAFF", permissions: ["reports"], branchIds })).id;
  limitedMember = await memberId(limited);
  reader = (await makeMember(a.id, { role: "STAFF", permissions: ["appointments"] })).id;
  const visits = [
    await makeDoctorVisit(a),
    await makeDoctorVisit(a, a.branchB.id),
    await makeDoctorVisit(b),
  ];
  for (const [i, name] of ["Amal", "Basma", "Stranger"].entries()) {
    await prisma.profile.update({ where: { id: visits[i].patient.id }, data: { fullName: name } });
  }
  day = visits[0].slot.date.toISOString().slice(0, 10);
});
after(() => api.close());

const memberId = async (userId: string) =>
  (await prisma.clinicMember.findFirstOrThrow({ where: { userId } })).id;

async function download(user: string, query = `from=${day}&to=${day}`) {
  const res = await api.open(`exports?${query}`, { user, clinic: a });
  const chunks: Buffer[] = [];
  for await (const chunk of res) chunks.push(chunk as Buffer);
  return { status: res.statusCode, headers: res.headers, bytes: Buffer.concat(chunks) };
}

test("the file: an Excel of this clinic's patients, in the member's branches", async () => {
  const all = await download(admin);
  assert.equal(all.status, 200);
  assert.match(String(all.headers["content-type"]), /spreadsheetml/);
  assert.equal(all.headers["cache-control"], "no-store");
  const disposition = String(all.headers["content-disposition"]);
  assert.ok(decodeURIComponent(disposition).endsWith(`${day}.xlsx`), disposition);
  const everyone = await readWorkbook(all.bytes);
  assert.ok(everyone.text.includes("Amal") && everyone.text.includes("Basma"));
  assert.ok(!everyone.text.includes("Stranger"));
  assert.ok(everyone.sheets.includes("السجلات الطبية"));

  const part = await readWorkbook((await download(limited)).bytes);
  assert.ok(part.text.includes("Amal") && !part.text.includes("Basma"));
  assert.ok(!part.sheets.includes("السجلات الطبية"));
});

test("the file: refused without `reports`, and for a bad period", async () => {
  assert.equal((await download(reader)).status, 403);
  assert.equal((await api.call(`exports?from=${day}&to=${day}`, { clinic: a })).status, 401);
  const bad = ["", "from=x&to=y", "from=2026-02-01&to=2026-01-01", "from=2024-01-01&to=2026-01-01"];
  for (const query of [...bad, `from=${day}&to=${day}&branchId=x`]) {
    const res = await api.call(`exports?${query}`, { user: admin, clinic: a });
    assert.equal(res.status, 400, query);
    assert.match(String(res.body.error), /[\u0600-\u06FF]/, query);
  }
});

test("finding a patient for the filter", async () => {
  const find = async (user: string, query: string) => {
    const res = await api.call(`exports/patients?${query}`, { user, clinic: a });
    return res.status === 200
      ? (res.body as unknown as { name: string }[]).map((p) => p.name)
      : res.status;
  };
  assert.deepEqual(await find(admin, "query=Amal"), ["Amal"]);
  assert.deepEqual(await find(admin, "query=Stranger"), []);
  assert.deepEqual(await find(admin, ""), []);
  assert.equal(await find(reader, "query=Amal"), 403);
});

test("the daily report: the admin chooses who gets it, among those who may", async () => {
  const save = (user: string, values: object = {}) =>
    api.call("exports/schedule", {
      user,
      clinic: a,
      method: "PUT",
      body: JSON.stringify({
        enabled: true,
        sendTime: "21:30",
        coverage: "TODAY",
        recipients: [limitedMember],
        ...values,
      }),
    });
  assert.equal((await save(limited)).status, 403);
  assert.equal((await save(admin, { sendTime: "25:00" })).status, 422);
  assert.equal((await save(admin, { coverage: "WEEK" })).status, 400);
  assert.equal((await save(admin, { recipients: ["x"] })).status, 400);
  const outsider = await makeMember(b.id, { role: "ADMIN" });
  const notAllowed = [await memberId(reader), await memberId(outsider.id), randomUUID()];
  assert.equal((await save(admin, { recipients: notAllowed })).status, 422);
  assert.equal(await prisma.dataReportSettings.count({ where: { clinicId: a.id } }), 0);

  const res = await save(admin, { recipients: [...notAllowed, limitedMember] });
  assert.equal(res.status, 200, String(res.body.error));
  const row = await prisma.dataReportSettings.findUniqueOrThrow({ where: { clinicId: a.id } });
  assert.deepEqual([row.enabled, row.sendMinute, row.coverage], [true, 1290, "TODAY"]);
  const chosen = await prisma.staffEventRecipient.findMany({ where: { clinicId: a.id } });
  assert.deepEqual(
    chosen.map((r) => r.memberId),
    [limitedMember]
  );
});
