import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeMember, makeProfile, type TestClinic } from "@clinica/core/testing/db";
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

const send = (user: string, method: string, path: string, body?: unknown, clinic = a) =>
  api.call(path, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const role = { name: "Reception", description: "", permissions: ["messages"] };

test("only clinic admins manage the team; no permission stands in for it", async () => {
  const everything = [
    "services",
    "offers",
    "patient_packages",
    "messages",
    "quick_replies",
    "agent",
    "appointments",
    "patients",
    "doctors",
    "reports",
  ];
  const staff = (await makeMember(a.id, { role: "STAFF", permissions: everything })).id;
  const doctor = (await makeMember(a.id, { role: "DOCTOR" })).id;
  for (const user of [staff, doctor]) {
    assert.equal((await send(user, "POST", "team/roles", role)).status, 403);
    const promote = await send(user, "PUT", `team/members/${user}/role`, { assignment: "admin" });
    assert.equal(promote.status, 403);
  }
  assert.equal((await send(admin, "POST", "team/roles", role, b)).status, 403);
  const platform = (await makeProfile({ isPlatformAdmin: true })).id;
  assert.equal(
    (await send(platform, "POST", "team/roles", { ...role, name: "Platform" })).status,
    201
  );
});

test("roles: created, changed and deleted, but not while someone holds them", async () => {
  const { body, status } = await send(admin, "POST", "team/roles", role);
  assert.equal(status, 201);
  const path = `team/roles/${body.id}`;
  assert.equal((await send(admin, "POST", "team/roles", role)).status, 422);
  assert.equal(
    (await send(admin, "PUT", path, { ...role, permissions: ["nonsense"] })).status,
    422
  );
  assert.equal((await send(admin, "PUT", path, { ...role, permissions: ["agent"] })).status, 200);

  const member = (await makeMember(a.id, { role: "STAFF", permissions: [] })).id;
  const assign = await send(admin, "PUT", `team/members/${member}/role`, { assignment: body.id });
  assert.equal(assign.status, 200);
  assert.equal((await send(member, "PUT", "ai-settings/agent", { enabled: true })).status, 200);
  assert.equal((await send(admin, "DELETE", path)).status, 422);
  assert.equal((await send(admin, "DELETE", `team/members/${member}`)).status, 200);
  assert.equal((await send(admin, "DELETE", path)).status, 200);
});

test("a member can't be given another clinic's role or branch", async () => {
  const member = (await makeMember(a.id, { role: "STAFF", permissions: ["messages"] })).id;
  const theirs = await prisma.clinicRole.create({
    data: { clinicId: b.id, name: "Theirs", permissions: ["agent"] },
  });
  const change = (what: string, body: unknown, user = member) =>
    send(admin, "PUT", `team/members/${user}/${what}`, body);
  assert.equal((await change("role", { assignment: theirs.id })).status, 422);
  assert.equal((await change("role", { assignment: "owner" })).status, 400);
  const outside = { allBranches: false, branchIds: [b.branchA.id] };
  assert.equal((await change("branches", outside)).status, 422);
  assert.equal((await change("branches", { allBranches: false, branchIds: [] })).status, 422);
  assert.equal((await change("branches", {})).status, 400);

  const own = { allBranches: false, branchIds: [a.branchA.id] };
  assert.equal((await change("branches", own)).status, 200);
  const stranger = (await makeMember(b.id, { role: "STAFF", permissions: [] })).id;
  assert.equal((await change("branches", own, stranger)).status, 422);
  assert.equal((await send(admin, "DELETE", `team/members/${stranger}`)).status, 422);
});

test("an invitation creates an account of this clinic, once", async () => {
  const email = `${randomUUID()}@example.com`;
  const invite = { email, fullName: "New Member", assignment: "admin" };
  const res = await send(admin, "POST", "team/members", invite);
  assert.equal(res.status, 201);
  assert.equal(typeof res.body.emailSent, "boolean");
  const user = await prisma.user.findFirstOrThrow({ where: { email } });
  assert.equal(user.clinicId, a.id);
  assert.equal((await send(admin, "POST", "team/members", invite)).status, 422);
});

test("AI settings need `agent`, and the waiting time stays within its range", async () => {
  const id = (await makeMember(a.id, { role: "STAFF", permissions: ["messages"] })).id;
  assert.equal((await send(id, "PUT", "ai-settings/agent", { enabled: false })).status, 403);
  assert.equal((await send(admin, "PUT", "ai-settings/agent", { enabled: "no" })).status, 400);
  assert.equal((await send(admin, "PUT", "ai-settings/debounce", { seconds: null })).status, 400);
  const kept = await send(admin, "PUT", "ai-settings/debounce", { seconds: 9999 });
  assert.deepEqual([kept.status, kept.body.seconds], [200, 120]);

  for (const setting of ["agent", "voice-reply", "image-analysis", "image-auto-reply"]) {
    const res = await send(admin, "PUT", `ai-settings/${setting}`, { enabled: false });
    assert.equal(res.status, 200, setting);
  }
  const row = await prisma.clinicAiCredit.findUniqueOrThrow({ where: { clinicId: a.id } });
  assert.deepEqual(
    [row.aiEnabled, row.voiceReplyEnabled, row.imageAnalysisEnabled, row.imageAutoReplyEnabled],
    [false, false, false, false]
  );
});
