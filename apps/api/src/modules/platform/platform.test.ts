import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import {
  makeClinic,
  makeHealthQuestion,
  makeMember,
  makeProfile,
  type TestClinic,
} from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";
import { outside } from "../../testing/outside-world";
import { newPhone } from "../../testing/whatsapp";

let api: TestApi;
let platform: string;
let admin: string;
/** A clinic of its own for every test. */
let a: TestClinic;
let b: TestClinic;
const defaults = { ...outside };
const tag = `${process.pid}-${Date.now().toString(36)}`;
let n = 0;
const unique = (what: string) => `${what}-${tag}-${++n}`;

before(async () => {
  api = await startTestApi();
  platform = (await makeProfile({ isPlatformAdmin: true })).id;
});
beforeEach(async () => {
  Object.assign(outside, defaults);
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
});
after(() => api.close());

const send = (method: string, path: string, body?: unknown, user: string | undefined = platform) =>
  api.call(path, { user, method, ...(body !== undefined && { body: JSON.stringify(body) }) });
const status = async (...args: Parameters<typeof send>) => (await send(...args)).status;
/** A route under the clinic, answering its data. */
const at = (path: string, clinic = a) => `platform/clinics/${clinic.id}/${path}`;
async function data(method: string, path: string, body?: unknown) {
  const res = await send(method, path, body);
  assert.ok(res.status < 300, `${method} ${path}: ${res.status} ${String(res.body.error)}`);
  return res.body as Record<string, never>;
}

// ─── Access ───────────────────────────────────────────────────────────────────

const id = randomUUID();
const CLINIC_ROUTES = [
  "PUT kind",
  "POST members",
  "PUT ai-profile",
  "PUT ai-settings/agent",
  "PUT ai-settings/voice-reply",
  "PUT ai-settings/image-analysis",
  "PUT ai-settings/image-auto-reply",
  "PUT ai-settings/debounce",
  "POST units/top-up",
  "POST units/adjustment",
  "PUT units/low-threshold",
  "PUT units/prices",
  "POST agents",
  "PUT agents/branch-routing",
  `PUT agents/${id}`,
  `DELETE agents/${id}`,
  "POST knowledge",
  `PUT knowledge/${id}`,
  `PATCH knowledge/${id}/active`,
  `DELETE knowledge/${id}`,
  "POST health-form/sections",
  `PUT health-form/sections/${id}`,
  `DELETE health-form/sections/${id}`,
  `POST health-form/sections/${id}/restore`,
  `POST health-form/sections/${id}/move`,
  "POST health-form/questions",
  `PUT health-form/questions/${id}`,
  `DELETE health-form/questions/${id}`,
  `POST health-form/questions/${id}/restore`,
  `POST health-form/questions/${id}/move`,
  "POST numbers",
  `POST numbers/${id}/link`,
  `GET numbers/${id}/status`,
  `POST numbers/${id}/history-sync`,
  `DELETE numbers/${id}/history-sync`,
  `POST numbers/${id}/disconnect`,
  `DELETE numbers/${id}`,
  `PUT numbers/${id}/primary`,
  `GET numbers/${id}/removal-impact`,
  `PUT numbers/${id}/branch`,
  "PUT official-whatsapp",
  "DELETE official-whatsapp",
  "GET official-whatsapp/templates",
  "POST official-whatsapp/templates",
  "DELETE official-whatsapp/templates/x",
  "POST official-whatsapp/templates/send",
];

test("the whole console is for platform admins: a clinic's own admin is refused", async () => {
  const routes = [
    ["GET", "platform/clinics"],
    ["POST", "platform/clinics"],
    ["GET", "platform/clinic-requests"],
    ["POST", `platform/clinic-requests/${id}/reject`],
    ["POST", "platform/clinic-logos/upload"],
    ["PATCH", `platform/clinics/${a.id}`],
    ...CLINIC_ROUTES.map((r) => r.split(" ")).map(([method, path]) => [method, at(path)]),
  ];
  for (const [method, path] of routes) {
    const call = { method, ...(/^P/.test(method) && { body: "{}" }) };
    assert.equal((await api.call(path, call)).status, 401, `${method} ${path}`);
    // On the clinic's own address too, where they do have a role.
    for (const clinic of [undefined, a]) {
      const res = await api.call(path, { ...call, user: admin, clinic });
      assert.equal(res.status, 403, `${method} ${path}`);
    }
  }
});

test("a clinic that doesn't exist is a 404 everywhere", async () => {
  const good: Record<string, unknown> = {
    "PUT kind": { kind: "CENTER" },
    "PUT ai-settings/agent": { enabled: true },
    "POST units/top-up": { units: "5" },
    "DELETE official-whatsapp": undefined,
    "GET official-whatsapp/templates": undefined,
    [`DELETE numbers/${id}`]: undefined,
  };
  for (const clinic of [randomUUID(), "x"]) {
    for (const [route, body] of Object.entries(good)) {
      const [method, path] = route.split(" ");
      assert.equal(await status(method, `platform/clinics/${clinic}/${path}`, body), 404, route);
    }
    assert.equal(await status("PATCH", `platform/clinics/${clinic}`, { name: "x" }), 404);
  }
});

// ─── Requests and clinics ─────────────────────────────────────────────────────

const requestForm = (values: object = {}) => ({
  requesterName: "Sara",
  requesterEmail: `${unique("ask")}@example.com`,
  requestedClinicName: unique("Clinic"),
  requesterPhone: "",
  requestedSlug: "",
  note: "",
  ...values,
});
const ask = (values: object, ip: string) =>
  api.call("clinic-requests", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: JSON.stringify(values),
  });
async function pendingRequest() {
  const form = requestForm();
  assert.equal((await ask(form, unique("ip"))).status, 201);
  return prisma.clinicRequest.findFirstOrThrow({ where: { requesterEmail: form.requesterEmail } });
}

test("anyone can ask for a clinic, five times an hour, with a complete form", async () => {
  const ip = unique("ip");
  assert.equal((await ask(requestForm({ requesterEmail: "no" }), ip)).status, 400);
  assert.equal((await ask(requestForm({ note: "x".repeat(2001) }), ip)).status, 400);
  assert.equal((await ask({}, ip)).status, 400);
  const form = requestForm({ note: "please" });
  assert.equal((await ask(form, ip)).status, 201);
  const row = await prisma.clinicRequest.findFirstOrThrow({
    where: { requesterEmail: form.requesterEmail },
  });
  assert.deepEqual([row.status, row.note, row.requesterPhone], ["PENDING", "please", null]);

  for (let i = 0; i < 4; i++) assert.equal((await ask(requestForm(), ip)).status, 201);
  const late = requestForm();
  assert.equal((await ask(late, ip)).status, 422);
  const where = { requesterEmail: late.requesterEmail };
  assert.equal(await prisma.clinicRequest.count({ where }), 0);
  assert.equal((await ask(late, unique("ip"))).status, 201);
});

test("the requests, by state; a request is rejected once", async () => {
  const request = await pendingRequest();
  const inList = async (state: string) =>
    (
      (await data("GET", `platform/clinic-requests?status=${state}`)).items as { id: string }[]
    ).some((r) => r.id === request.id);
  assert.equal(await inList("PENDING"), true);
  assert.equal(await inList("REJECTED"), false);
  assert.equal(await status("GET", "platform/clinic-requests?status=nonsense"), 200);

  const reject = (requestId: string) =>
    status("POST", `platform/clinic-requests/${requestId}/reject`);
  assert.equal(await reject(randomUUID()), 404);
  assert.equal(await reject(request.id), 200);
  assert.equal(await reject(request.id), 422);
  const row = await prisma.clinicRequest.findUniqueOrThrow({ where: { id: request.id } });
  assert.deepEqual([row.status, row.reviewedById], ["REJECTED", platform]);
  // Nor can it be approved any more.
  const name = unique("Clinic");
  assert.equal(
    await status("POST", "platform/clinics", newClinic({ name, requestId: request.id })),
    422
  );
  assert.equal(await prisma.clinic.count({ where: { name } }), 0);
});

const newClinic = (values: object = {}) => ({
  name: unique("Clinic"),
  slug: "",
  logoUrl: "",
  primaryColor: "",
  accentColor: "",
  adminName: "Mona",
  adminEmail: `${unique("Boss")}@Example.com`,
  adminPhone: "",
  kind: "CENTER",
  ...values,
});

test("creating a clinic: its branch, admin, roles and units, ready to use", async () => {
  const form = newClinic({
    slug: unique("made"),
    adminPhone: "0100 123 4567",
    kind: "SOLO_DOCTOR",
  });
  const made = await data("POST", "platform/clinics", form);
  assert.deepEqual([made.slug, made.domainReady], [form.slug, true]);
  const clinic = await prisma.clinic.findUniqueOrThrow({
    where: { id: made.clinicId },
    include: { branches: true, members: { include: { user: true } }, aiCredit: true, roles: true },
  });
  assert.deepEqual([clinic.name, clinic.kind, clinic.isActive], [form.name, "SOLO_DOCTOR", true]);
  assert.deepEqual(
    clinic.branches.map((branch) => branch.isMain),
    [true]
  );
  assert.ok(clinic.aiCredit);
  assert.ok(clinic.roles.length > 0);
  const [member] = clinic.members;
  assert.deepEqual([member.role, member.user.phone], ["ADMIN", "201001234567"]);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: member.userId } });
  assert.deepEqual([user.email, user.clinicId], [form.adminEmail.toLowerCase(), clinic.id]);

  // The same person may manage a second clinic, as another account.
  const second = newClinic({ adminEmail: form.adminEmail });
  assert.equal(await status("POST", "platform/clinics", second), 201);
});

test("a slug: as typed or refused; from the name when left out", async () => {
  const create = (values: object) => send("POST", "platform/clinics", newClinic(values));
  assert.equal((await create({ slug: a.slug })).status, 422);
  assert.equal((await create({ slug: "admin" })).status, 422);
  assert.equal((await create({ slug: "-bad-" })).status, 400);
  const name = unique("Smile Clinic");
  const first = await create({ name });
  const again = await create({ name });
  assert.equal(again.body.slug, `${String(first.body.slug)}-2`);
  assert.match(String((await create({ name: "عيادة النور" })).body.slug), /^clinic(-\d+)?$/);
  assert.equal((await create({ adminPhone: "12" })).status, 422);
  assert.equal((await create({ requestId: randomUUID() })).status, 404);
});

test("approving a request creates its clinic, once, even when two admins press together", async () => {
  const request = await pendingRequest();
  const approve = () => send("POST", "platform/clinics", newClinic({ requestId: request.id }));
  const results = await Promise.all([approve(), approve()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 422]);
  const winner = results.find((r) => r.status === 201)!;
  const row = await prisma.clinicRequest.findUniqueOrThrow({ where: { id: request.id } });
  assert.deepEqual(
    [row.status, row.createdClinicId, row.reviewedById],
    ["APPROVED", winner.body.clinicId, platform]
  );
  assert.equal(await status("POST", `platform/clinic-requests/${request.id}/reject`), 422);
});

test("the clinics: found by name or slug, and by whether they are open", async () => {
  await prisma.clinic.update({ where: { id: b.id }, data: { isActive: false } });
  const found = async (query: string) =>
    ((await data("GET", `platform/clinics?${query}`)).items as { id: string }[]).map((c) => c.id);
  assert.deepEqual(await found(`query=${a.slug}`), [a.id]);
  assert.deepEqual(await found(`query=${b.slug}&active=active`), []);
  assert.deepEqual(await found(`query=${b.slug}&active=inactive`), [b.id]);
});

test("editing a clinic: what is left out stays, what is emptied is cleared", async () => {
  const clinic = () => prisma.clinic.findUniqueOrThrow({ where: { id: a.id } });
  const path = `platform/clinics/${a.id}`;
  await data("PATCH", path, { name: "New", description: "About", primaryColor: "#0B1F3A" });
  await data("PATCH", path, { isActive: false });
  let row = await clinic();
  assert.deepEqual(
    [row.name, row.description, row.primaryColor, row.isActive],
    ["New", "About", "#0B1F3A", false]
  );
  await data("PATCH", path, { description: "", slug: "stolen" });
  row = await clinic();
  assert.deepEqual([row.description, row.slug, row.name], [null, a.slug, "New"]);
  assert.equal(await status("PATCH", path, { name: " " }), 400);
  assert.equal(await status("PATCH", path, { primaryColor: "red" }), 400);
  assert.equal(await status("PATCH", path, { isActive: "no" }), 400);

  assert.equal(await status("PUT", at("kind"), { kind: "HOSPITAL" }), 400);
  await data("PUT", at("kind"), { kind: "SOLO_DOCTOR" });
  assert.equal((await clinic()).kind, "SOLO_DOCTOR");
});

test("a member added with a password belongs to that clinic only", async () => {
  const email = `${unique("admin")}@example.com`;
  const manager = { kind: "admin", roleId: "", allBranches: true, branchIds: [] };
  const form = { fullName: "Omar", email, password: "long enough", ...manager };
  assert.equal(await status("POST", at("members"), { ...form, password: "short" }), 400);
  await data("POST", at("members"), form);
  const user = await prisma.user.findFirstOrThrow({ where: { email } });
  assert.equal(user.clinicId, a.id);
  assert.notEqual(user.passwordHash, form.password);
  assert.equal(await status("POST", at("members"), form), 422);
  assert.equal(await status("POST", at("members", b), form), 201);
});

test("staff added from the console get a role of the clinic, in its branches", async () => {
  const role = (clinicId: string) =>
    prisma.clinicRole.create({
      data: { clinicId, name: unique("role"), permissions: ["messages"] },
    });
  const [own, theirs] = await Promise.all([role(a.id), role(b.id)]);
  const staff = (values: object = {}) => ({
    fullName: "Mona",
    email: `${unique("staff")}@example.com`,
    password: "long enough",
    kind: "staff",
    roleId: own.id,
    allBranches: false,
    branchIds: [a.branchA.id],
    ...values,
  });
  assert.equal(await status("POST", at("members"), staff({ roleId: "" })), 400);
  assert.equal(await status("POST", at("members"), staff({ roleId: theirs.id })), 422);
  assert.equal(await status("POST", at("members"), staff({ branchIds: [b.branchA.id] })), 422);
  const form = staff();
  await data("POST", at("members"), form);
  const { members, roles } = (await data("GET", at("info"))) as Record<string, never[]>;
  assert.ok((roles as { id: string }[]).some((r) => r.id === own.id));
  const row = (members as { email: string }[]).find((m) => m.email === form.email);
  assert.partialDeepStrictEqual(row, { isAdmin: false, roleName: own.name, branchNames: ["A"] });
});

test("a logo's upload slot: images only, two megabytes at most", async () => {
  const slot = (values: object) =>
    send("POST", "platform/clinic-logos/upload", { mimeType: "image/png", size: 1000, ...values });
  const res = await slot({ clinicId: a.id });
  assert.equal(res.status, 200, String(res.body.error));
  assert.ok(String(res.body.publicUrl).includes(a.id));
  assert.equal((await slot({})).status, 200);
  assert.equal((await slot({ size: 3 * 1024 * 1024 })).status, 422);
  assert.equal((await slot({ mimeType: "text/html" })).status, 422);
  assert.equal((await slot({ clinicId: "../x" })).status, 400);
});

// ─── The clinic's AI ──────────────────────────────────────────────────────────

test("units: added, corrected, and written down with who did it", async () => {
  assert.equal((await data("POST", at("units/top-up"), { units: "500" })).unitBalance, 500);
  const corrected = { units: "-200", note: " refund " };
  assert.equal((await data("POST", at("units/adjustment"), corrected)).unitBalance, 300);
  const ledger = await prisma.aiUnitLedger.findMany({
    where: { clinicId: a.id },
    orderBy: { createdAt: "asc" },
  });
  assert.deepEqual(
    ledger.map((l) => [l.type, l.actorId, l.note]),
    [
      ["TOPUP", platform, null],
      ["ADJUSTMENT", platform, "refund"],
    ]
  );
  for (const units of ["0", "-5", "1.5", "", "99999999999", 5]) {
    assert.equal(await status("POST", at("units/top-up"), { units }), 400, String(units));
  }
  assert.equal(await status("POST", at("units/adjustment"), { units: "0" }), 400);

  await data("PUT", at("units/low-threshold"), { units: "0" });
  assert.equal(await status("PUT", at("units/low-threshold"), { units: "-1" }), 400);
  const credit = await prisma.clinicAiCredit.findUniqueOrThrow({ where: { clinicId: a.id } });
  assert.deepEqual([credit.unitBalance.toNumber(), credit.lowUnitsThreshold], [300, 0]);
});

test("unit prices: the clinic's own, halves allowed, numbers for the page", async () => {
  await data("POST", at("units/top-up"), { units: "10" });
  await data("PUT", at("units/prices"), { reply: "0.5", staffReply: "2", campaign: "0" });
  const units = await data("GET", at("units"));
  assert.deepEqual(units.prices, { reply: 0.5, staffReply: 2, campaign: 0 });
  assert.equal(units.unitBalance, 10);
  assert.deepEqual(
    (units.movements as { amount: number }[]).map((m) => m.amount),
    [10]
  );
  const other = await data("GET", at("units", b));
  assert.deepEqual(other.prices, { reply: 1, staffReply: 1, campaign: 1 });
  for (const reply of ["-1", "0.555", "", "x", 1]) {
    const body = { reply, staffReply: "1", campaign: "1" };
    assert.equal(await status("PUT", at("units/prices"), body), 400, String(reply));
  }
});

test("the AI switches and instructions reach the clinic in the path, and no other", async () => {
  await data("PUT", at("ai-settings/agent"), { enabled: false });
  await data("PUT", at("ai-settings/voice-reply"), { enabled: true });
  const credit = await prisma.clinicAiCredit.findUniqueOrThrow({ where: { clinicId: a.id } });
  assert.deepEqual([credit.aiEnabled, credit.voiceReplyEnabled], [false, true]);
  assert.equal(await prisma.clinicAiCredit.count({ where: { clinicId: b.id } }), 0);
  const { seconds } = await data("PUT", at("ai-settings/debounce"), { seconds: 99_999 });
  const clinic = await prisma.clinic.findUniqueOrThrow({ where: { id: a.id } });
  assert.equal(clinic.debounceSeconds, seconds);
  assert.ok(seconds < 99_999);

  const profile = { about: "x", rules: "", restrictions: "", workflow: "", specialCases: "" };
  await data("PUT", at("ai-profile"), profile);
  assert.equal(await status("PUT", at("ai-profile"), { about: "x" }), 400);
  const saved = await prisma.clinicAiProfile.findUniqueOrThrow({ where: { clinicId: a.id } });
  assert.equal(saved.about, "x");
});

test("AI employees: one at a time on duty, each within its own clinic", async () => {
  const day = (startTime: string, endTime: string) => ({
    alwaysOn: false,
    hours: [{ dayOfWeek: "SUN", startTime, endTime }],
  });
  const agent = (name: string, values: object) => ({
    name,
    isActive: true,
    scope: "CLINIC",
    branchAccess: "ALL_BRANCHES",
    instructions: {},
    ...values,
  });
  const nour = await data("POST", at("agents"), agent("Nour", day("09:00", "12:00")));
  assert.equal(await status("POST", at("agents"), agent("Nour", day("13:00", "15:00"))), 422);
  assert.equal(await status("POST", at("agents"), agent("Adam", day("11:00", "15:00"))), 422);
  assert.equal(await status("POST", at("agents"), { name: "Adam" }), 400);
  await data("POST", at("agents"), agent("Adam", day("12:00", "15:00")));

  const change = agent("Nour", day("08:00", "12:00"));
  await data("PUT", at(`agents/${nour.id}`), change);
  assert.equal(await status("PUT", at(`agents/${nour.id}`, b), change), 404);
  assert.equal(await status("DELETE", at(`agents/${nour.id}`, b)), 404);
  assert.equal(await status("DELETE", at(`agents/${nour.id}`)), 200);
  assert.equal(await prisma.aiAgent.count({ where: { clinicId: a.id } }), 1);
});

test("knowledge: one document per slug, changed only under its own clinic", async () => {
  const doc = { title: "Prices", slug: "Price List", summary: "s", content: "c", isActive: true };
  const { id: docId } = await data("POST", at("knowledge"), doc);
  const row = () => prisma.knowledgeDoc.findUnique({ where: { id: docId } });
  assert.equal((await row())!.slug, "price-list");
  assert.equal(await status("POST", at("knowledge"), doc), 422);
  assert.equal(await status("POST", at("knowledge", b), doc), 201);
  assert.equal(await status("POST", at("knowledge"), { ...doc, slug: "عربي" }), 400);

  assert.equal(await status("PUT", at(`knowledge/${docId}`, b), { ...doc, slug: "x" }), 404);
  assert.equal(await status("PATCH", at(`knowledge/${docId}/active`, b), { isActive: false }), 404);
  assert.equal(await status("DELETE", at(`knowledge/${docId}`, b)), 404);
  await data("PUT", at(`knowledge/${docId}`), { ...doc, title: "New" });
  await data("PATCH", at(`knowledge/${docId}/active`), { isActive: false });
  assert.deepEqual([(await row())!.title, (await row())!.isActive], ["New", false]);
  await data("DELETE", at(`knowledge/${docId}`));
  assert.equal(await row(), null);
});

// ─── Health questions ─────────────────────────────────────────────────────────

test("the health form: built, ordered, and archived instead of deleted once answered", async () => {
  const section = async (title: string) =>
    (await data("POST", at("health-form/sections"), { title })).id as string;
  const [one, two] = [await section("One"), await section("Two")];
  const order = async () =>
    (
      await prisma.healthProfileSection.findMany({
        where: { clinicId: a.id },
        orderBy: { sortOrder: "asc" },
      })
    ).map((s) => s.title);
  await data("POST", at(`health-form/sections/${two}/move`), { dir: "up" });
  assert.deepEqual(await order(), ["Two", "One"]);
  assert.equal(await status("POST", at(`health-form/sections/${two}/move`), { dir: "left" }), 400);

  const input = {
    sectionId: one,
    label: "Allergies?",
    type: "TEXT",
    audience: "PATIENT",
    required: true,
  };
  const { id: questionId } = await data("POST", at("health-form/questions"), input);
  assert.equal(await status("POST", at("health-form/questions", b), input), 422);
  const question = at(`health-form/questions/${questionId}`);
  await data("PUT", question, { ...input, label: "Any allergies?" });
  assert.equal(await status("PUT", question, { ...input, label: "" }), 400);

  const patient = await makeMember(a.id, { role: "PATIENT" });
  await prisma.patientHealthProfile.create({
    data: {
      clinicId: a.id,
      patientId: patient.id,
      answers: {
        create: {
          clinicId: a.id,
          questionId,
          value: "None",
          questionSnapshot: {},
          source: "PATIENT",
          updatedById: patient.id,
        },
      },
    },
  });
  assert.equal((await data("DELETE", question)).archived, true);
  assert.equal((await data("DELETE", at(`health-form/sections/${one}`))).archived, true);
  assert.equal(await status("POST", `${question}/restore`), 422);
  await data("POST", at(`health-form/sections/${one}/restore`));
  await data("POST", `${question}/restore`);
  assert.equal((await data("DELETE", at(`health-form/sections/${two}`))).archived, false);
  assert.deepEqual(await order(), ["One"]);
});

test("another clinic's health questions can't be reached", async () => {
  const theirs = await makeHealthQuestion(b.id);
  const bodies: Record<string, unknown> = {
    move: { dir: "up" },
    sections: { title: "x" },
    questions: {
      sectionId: theirs.sectionId,
      label: "x",
      type: "TEXT",
      audience: "PATIENT",
      required: false,
    },
  };
  for (const [kind, rowId] of [
    ["sections", theirs.sectionId],
    ["questions", theirs.id],
  ]) {
    const path = at(`health-form/${kind}/${rowId}`);
    assert.equal(await status("PUT", path, bodies[kind]), 404, kind);
    assert.equal(await status("DELETE", path), 404, kind);
    assert.equal(await status("POST", `${path}/restore`), 404, kind);
    assert.equal(await status("POST", `${path}/move`, bodies.move), 404, kind);
  }
});

// ─── WhatsApp ─────────────────────────────────────────────────────────────────

const metaId = () => newPhone();
const connect = (values: object = {}, clinic = a) =>
  send("PUT", at("official-whatsapp", clinic), {
    phoneNumberId: metaId(),
    wabaId: "777",
    accessToken: "meta-token",
    ...values,
  });

test("the official number: the token is needed once and never shown", async () => {
  assert.equal((await connect({ accessToken: "" })).status, 422);
  assert.equal((await connect({ phoneNumberId: "abc" })).status, 400);
  const phoneNumberId = metaId();
  const first = await connect({ phoneNumberId });
  assert.equal(first.status, 200, String(first.body.error));
  assert.deepEqual(Object.keys(first.body).sort(), ["verifyToken", "webhookToken"]);
  const row = () =>
    prisma.whatsappConfig.findFirstOrThrow({
      where: { clinicId: a.id, provider: "META_CLOUD" },
    });
  const { accessTokenCipher } = await row();
  assert.ok(!accessTokenCipher!.includes("meta-token"));

  const again = await connect({ phoneNumberId, wabaId: "888", accessToken: "" });
  assert.deepEqual([again.status, again.body.webhookToken], [200, first.body.webhookToken]);
  assert.deepEqual(
    [(await row()).wabaId, (await row()).accessTokenCipher],
    ["888", accessTokenCipher]
  );

  // One clinic per number, until it is removed there.
  assert.equal((await connect({ phoneNumberId }, b)).status, 422);
  await data("DELETE", at("official-whatsapp"));
  assert.equal((await connect({ phoneNumberId }, b)).status, 200);
});

test("templates: written, tried and deleted on the clinic's Meta account", async () => {
  const template = {
    name: "visit",
    category: "UTILITY",
    language: "ar",
    headerText: "",
    bodyText: "Hi {{1}}",
    footerText: "",
    examples: ["Sara"],
    buttons: [{ type: "URL", text: "Open", url: "https://example.com", phoneNumber: "" }],
  };
  assert.equal(await status("POST", at("official-whatsapp/templates"), template), 404);
  const phoneNumberId = metaId();
  await connect({ phoneNumberId });

  const calls: { method: string; url: URL; body: Record<string, unknown> }[] = [];
  outside.metaWrite = async (method, url, body) => {
    calls.push({ method, url, body });
    return { id: "1", status: "PENDING", messages: [{ id: "wamid.1" }] };
  };
  assert.deepEqual(await data("POST", at("official-whatsapp/templates"), template), {
    status: "PENDING",
  });
  const sent = { phone: "201001234567", variables: ["Sara"], name: "visit", language: "ar" };
  assert.equal(await status("POST", at("official-whatsapp/templates/send"), sent), 200);
  assert.equal(
    await status("POST", at("official-whatsapp/templates/send"), { ...sent, phone: "+20 1" }),
    400
  );
  assert.equal(await status("DELETE", at("official-whatsapp/templates/visit")), 200);

  const [created, message, removed] = calls;
  assert.equal(calls.length, 3);
  assert.ok(created.url.pathname.endsWith("/777/message_templates"));
  const buttons = (created.body.components as { type: string }[]).at(-1);
  assert.deepEqual(buttons, {
    type: "BUTTONS",
    buttons: [{ type: "URL", text: "Open", url: "https://example.com" }],
  });
  assert.ok(message.url.pathname.endsWith(`/${phoneNumberId}/messages`));
  assert.equal(message.body.to, "201001234567");
  assert.deepEqual([removed.method, removed.url.searchParams.get("name")], ["DELETE", "visit"]);

  outside.metaWrite = async () => {
    throw new Error("down");
  };
  assert.equal(await status("POST", at("official-whatsapp/templates"), template), 422);
});

test("the clinic's numbers, in any branch, but not another clinic's", async () => {
  const number = (clinicId: string) =>
    prisma.whatsappConfig.create({
      data: {
        clinicId,
        provider: "EVOLUTION",
        evolutionInstanceName: unique("wa"),
        webhookToken: randomUUID(),
      },
    });
  const [ours, theirs] = [await number(a.id), await number(b.id)];
  await data("PUT", at(`numbers/${ours.id}/primary`));
  await data("PUT", at(`numbers/${ours.id}/branch`), { branchId: a.branchB.id });
  const row = await prisma.whatsappConfig.findUniqueOrThrow({ where: { id: ours.id } });
  assert.deepEqual([row.isPrimary, row.branchId], [true, a.branchB.id]);
  assert.notEqual(
    await status("PUT", at(`numbers/${ours.id}/branch`), { branchId: b.branchA.id }),
    200
  );
  assert.equal(await status("PUT", at(`numbers/${theirs.id}/primary`)), 404);
  assert.equal(await status("GET", at(`numbers/${theirs.id}/removal-impact`)), 404);
  assert.equal(await status("DELETE", at(`numbers/${theirs.id}`)), 404);
  assert.equal(await status("DELETE", at(`numbers/${ours.id}`)), 200);
  assert.equal(await prisma.whatsappConfig.count({ where: { id: theirs.id } }), 1);
});
