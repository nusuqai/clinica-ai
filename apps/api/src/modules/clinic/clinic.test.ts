import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeMember, type TestClinic } from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let admin: string;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
});
after(() => api.close());

const send = (user: string, method: string, path: string, body?: unknown) =>
  api.call(path, {
    user,
    clinic: a,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const branch = (extra: object = {}) => ({
  name: "Downtown",
  address: null,
  mapsUrl: null,
  latitude: null,
  longitude: null,
  hasParking: false,
  parkingInfo: null,
  nearestLandmark: null,
  directions: null,
  phones: [],
  hours: [],
  ...extra,
});

test("branches: created, edited, made the main one and deleted", async () => {
  const hours = [{ dayOfWeek: "SAT", isClosed: false, openTime: "9:00", closeTime: "17:00" }];
  const made = await send(admin, "POST", "branches", branch({ hours }));
  assert.equal(made.status, 201);
  const path = `branches/${made.body.id}`;
  const [saved] = await prisma.branchHours.findMany({
    where: { branchId: String(made.body.id) },
  });
  assert.equal(saved.openTime, "09:00");

  assert.equal((await send(admin, "PUT", path, branch({ name: "Uptown" }))).status, 200);
  assert.equal((await send(admin, "PATCH", path, { isActive: false })).status, 200);
  assert.equal((await send(admin, "PUT", `${path}/main`)).status, 200);
  const main = await prisma.branch.findMany({ where: { clinicId: a.id, isMain: true } });
  assert.deepEqual([main.length, main[0].name, main[0].isActive], [1, "Uptown", false]);
  // The main one stays until another takes its place.
  assert.equal((await send(admin, "DELETE", path)).status, 422);
  assert.equal((await send(admin, "PUT", `branches/${a.branchA.id}/main`)).status, 200);
  assert.equal((await send(admin, "DELETE", path)).status, 200);
});

test("bad branch details are refused", async () => {
  const bad = [
    { name: " " },
    { latitude: 200 },
    { mapsUrl: "javascript:alert(1)" },
    { hours: [{ dayOfWeek: "SAT", isClosed: false, openTime: "late", closeTime: null }] },
  ];
  for (const extra of bad) {
    assert.equal((await send(admin, "POST", "branches", branch(extra))).status, 400);
  }
});

test("`branches` edits the member's own branch and nothing else", async () => {
  const member = (
    await makeMember(a.id, {
      role: "STAFF",
      permissions: ["branches"],
      branchIds: [a.branchA.id],
    })
  ).id;
  const own = `branches/${a.branchA.id}`;
  const before = await prisma.branch.findUniqueOrThrow({ where: { id: a.branchA.id } });
  const edit = branch({ name: "Mine", isMain: !before.isMain });
  assert.equal((await send(member, "PUT", own, edit)).status, 200);
  const saved = await prisma.branch.findUniqueOrThrow({ where: { id: a.branchA.id } });
  assert.deepEqual([saved.name, saved.isMain], ["Mine", before.isMain]);

  assert.equal((await send(member, "PUT", `branches/${a.branchB.id}`, edit)).status, 404);
  assert.equal((await send(member, "POST", "branches", edit)).status, 403);
  assert.equal((await send(member, "PATCH", own, { isActive: false })).status, 403);
  assert.equal((await send(member, "PUT", `${own}/main`)).status, 403);
  assert.equal((await send(member, "DELETE", own)).status, 403);
  assert.equal((await send(member, "PUT", "clinic", {})).status, 403);
});

test("another clinic's branches and specialties can't be touched", async () => {
  const theirs = await prisma.specialty.create({ data: { clinicId: b.id, name: "Theirs" } });
  const path = `branches/${b.branchA.id}`;
  assert.equal((await send(admin, "PUT", path, branch())).status, 404);
  assert.equal((await send(admin, "PATCH", path, { isActive: false })).status, 404);
  assert.equal((await send(admin, "PUT", `${path}/main`)).status, 404);
  assert.equal((await send(admin, "DELETE", path)).status, 404);
  const rename = await send(admin, "PATCH", `specialties/${theirs.id}`, { name: "Ours" });
  assert.equal(rename.status, 422);
  assert.equal((await send(admin, "DELETE", `specialties/${theirs.id}`)).status, 422);
  const kept = await prisma.specialty.findUniqueOrThrow({ where: { id: theirs.id } });
  assert.equal(kept.name, "Theirs");
});

test("specialties: one of each name, renamed and deleted", async () => {
  const made = await send(admin, "POST", "specialties", { name: "Dental" });
  assert.equal(made.status, 201);
  assert.equal((await send(admin, "POST", "specialties", { name: "dental" })).status, 422);
  assert.equal((await send(admin, "POST", "specialties", { name: " " })).status, 400);
  const path = `specialties/${made.body.id}`;
  assert.equal((await send(admin, "PATCH", path, { name: "Teeth" })).status, 200);
  assert.equal((await send(admin, "DELETE", path)).status, 200);
  assert.equal((await send(admin, "DELETE", path)).status, 422);
});

test("clinic details are saved as a whole", async () => {
  const info = {
    name: "New Name",
    description: null,
    phones: [{ type: "MOBILE", number: "0100", label: null, isPrimary: true }],
    socials: [{ platform: "FACEBOOK", url: "https://facebook.com/x" }],
  };
  assert.equal((await send(admin, "PUT", "clinic", info)).status, 200);
  const saved = await prisma.clinic.findUniqueOrThrow({
    where: { id: a.id },
    include: { phones: true, socials: true },
  });
  assert.deepEqual([saved.name, saved.phones.length, saved.socials.length], ["New Name", 1, 1]);
  const script = { ...info, socials: [{ platform: "FACEBOOK", url: "javascript:alert(1)" }] };
  assert.equal((await send(admin, "PUT", "clinic", script)).status, 400);
});

test("the knowledge list needs `agent`, and leaves out the text of the docs", async () => {
  await prisma.knowledgeDoc.create({
    data: { clinicId: a.id, slug: "fees", title: "Fees", summary: "s", content: "long" },
  });
  const { body, status } = await send(admin, "GET", "knowledge?query=fee&status=active&page=1");
  assert.equal(status, 200);
  const [doc] = body.items as Record<string, unknown>[];
  assert.equal(doc.title, "Fees");
  assert.ok(!("content" in doc));
  const staff = (await makeMember(a.id, { role: "STAFF", permissions: ["clinic"] })).id;
  assert.equal((await send(staff, "GET", "knowledge")).status, 403);
});
