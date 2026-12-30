import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import {
  makeBookableSlot,
  makeClinic,
  makeDoctorVisit,
  makeHealthQuestion,
  makeMember,
  makeProfile,
  type TestClinic,
} from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

// What each page of the web app is given: who may open it, and what it must leave out.

type Visit = Awaited<ReturnType<typeof makeDoctorVisit>>;
type Row = Record<string, unknown>;

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let admin: string;
let platformAdmin: string;
/** One visit in each branch of clinic A, and one at clinic B. */
let inA: Visit;
let inB: Visit;
let elsewhere: Visit;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  platformAdmin = (await makeProfile({ isPlatformAdmin: true })).id;
  [inA, inB, elsewhere] = await Promise.all([
    makeDoctorVisit(a),
    makeDoctorVisit(a, a.branchB.id),
    makeDoctorVisit(b),
  ]);
});
after(() => api.close());

const get = (user: string | undefined, path: string, clinic: TestClinic | undefined = a) =>
  api.call(path, { user, clinic });
const staff = async (permissions: string[], branchIds?: string[]) =>
  (
    await makeMember(a.id, { role: "STAFF", permissions, branchIds } as Parameters<
      typeof makeMember
    >[1])
  ).id;
const ids = (rows: unknown) => Object.values(rows as Row[]).map((r) => r.id);

/** Dashboard pages, by the permission that opens them. */
const PAGES: Record<string, string[]> = {
  reports: ["dashboard", "dashboard/reports", "exports/options"],
  agent: ["ai-settings", "ai-settings/usage"],
  appointments: ["appointments/options"],
  clinic: ["clinic", "specialties", "branches"],
  branches: ["branches"],
  doctors: ["doctors/options"],
  messages: ["inbox"],
  operations: ["operations"],
  patients: ["patients"],
  services: ["catalog", "catalog/packages"],
  offers: ["offers"],
  whatsapp: ["whatsapp/numbers", "whatsapp/automation"],
  campaigns: ["campaigns", "campaigns/new", "campaigns/opt-outs"],
};
const ADMIN_ONLY = ["team", "team-assistant/settings", "team-assistant/chats"];
const every = [...new Set(Object.values(PAGES).flat())];

test("a dashboard page opens with its own permission, and no other", async () => {
  for (const [permission, own] of Object.entries(PAGES)) {
    const member = await staff([permission]);
    for (const path of [...every, ...ADMIN_ONLY]) {
      const { status } = await get(member, path);
      const allowed = Object.entries(PAGES).some(([p, l]) => p === permission && l.includes(path));
      assert.equal(status, allowed ? 200 : 403, `${permission} → ${path}`);
    }
    assert.ok(own.length);
  }
});

test("an admin opens them all; doctors, patients, visitors and other clinics none", async () => {
  const strangers = [inA.login, inA.patient.id, elsewhere.login];
  for (const path of [...every, ...ADMIN_ONLY, "dashboard/shell"]) {
    assert.equal((await get(admin, path)).status, 200, path);
    for (const user of strangers) assert.equal((await get(user, path)).status, 403, path);
    assert.equal((await get(undefined, path)).status, 401, path);
  }
});

test("the shell counts only what the member may open", async () => {
  await prisma.clinicAiCredit.upsert({
    where: { clinicId: a.id },
    create: { clinicId: a.id, unitBalance: 7 },
    update: { unitBalance: 7 },
  });
  const without = (await get(await staff(["offers"]), "dashboard/shell")).body;
  assert.deepEqual([without.units, without.escalated, without.needsMe], [null, [], 0]);
  const withAgent = (await get(await staff(["agent"]), "dashboard/shell")).body;
  assert.equal((withAgent.units as Row).unitBalance, 7);
});

test("clinic-wide totals aren't told to a member limited to some branches", async () => {
  const limited = await staff(["reports"], [a.branchA.id]);
  for (const path of ["dashboard", "dashboard/reports"]) {
    const { stats, ai } = (await get(limited, path)).body as { stats: Row; ai?: unknown };
    assert.equal(stats.clinicWide, null);
    assert.equal(stats.totalUsers, undefined);
    assert.equal(stats.totalAppointments, 1);
    assert.ok(!ai);
    const whole = (await get(admin, path)).body.stats as Row;
    assert.ok((whole.clinicWide as Row).totalUsers);
    assert.ok((whole.totalAppointments as number) >= 2);
  }
  // Nor who gets the daily report.
  assert.equal((await get(limited, "exports/options")).body.schedule, null);
  assert.ok((await get(admin, "exports/options")).body.schedule);
});

test("a limited member's lists hold their own branches", async () => {
  const limited = await staff(
    ["branches", "doctors", "appointments", "services", "offers", "whatsapp"],
    [a.branchA.id]
  );
  const only = [a.branchA.id];
  assert.deepEqual(ids((await get(limited, "branches")).body), only);
  for (const path of ["doctors/options", "appointments/options", "catalog", "whatsapp/numbers"]) {
    assert.deepEqual(ids((await get(limited, path)).body.branches), only, path);
  }
  const doctors = ids((await get(limited, "appointments/options")).body.doctors);
  assert.ok(doctors.includes(inA.doctor.id) && !doctors.includes(inB.doctor.id));
  // An offer may run in branches they don't cover: shown, but marked.
  const offers = (await get(limited, "offers")).body.branches as { id: string; mine: boolean }[];
  assert.deepEqual(
    offers.filter((x) => x.mine).map((x) => x.id),
    only
  );
  assert.equal(offers.length, 2);
  // With `clinic`, a member manages every branch.
  const manager = await staff(["clinic"], [a.branchA.id]);
  assert.equal(ids((await get(manager, "branches")).body).length, 2);
});

test("a clinic's numbers come without the webhook's secrets", async () => {
  await prisma.whatsappConfig.create({
    data: {
      clinicId: b.id,
      provider: "META_CLOUD",
      phoneNumberId: randomUUID(),
      verifyToken: "verify-secret",
      webhookToken: `hook-${randomUUID()}`,
    },
  });
  const boss = (await makeMember(b.id, { role: "ADMIN" })).id;
  const { body } = await get(boss, "whatsapp/numbers", b);
  assert.equal((body.numbers as unknown[]).length, 1);
  assert.doesNotMatch(JSON.stringify(body), /verify-secret|hook-/);
  assert.equal((await get(boss, "whatsapp/automation", b)).body.provider, "META_CLOUD");
  // The platform team copies them to Meta.
  const path = `platform/clinics/${b.id}/numbers`;
  const console = await api.call(path, { user: platformAdmin });
  assert.match(JSON.stringify(console.body), /verify-secret/);
});

test("a doctor's page and tabs: only one the member can reach", async () => {
  const limited = await staff(["doctors"], [a.branchA.id]);
  for (const tab of ["", "/services", "/availability", "/days"]) {
    const path = (id: string) => `doctors/${id}${tab}`;
    assert.equal((await get(limited, path(inA.doctor.id))).status, 200, tab);
    assert.equal((await get(limited, path(inB.doctor.id))).status, 404, tab);
    assert.equal((await get(admin, path(elsewhere.doctor.id))).status, 404, tab);
    assert.equal((await get(await staff(["patients"]), path(inA.doctor.id))).status, 403, tab);
  }
  assert.equal((await get(admin, "doctors/nonsense")).status, 404);
});

test("a visit: its patient, its doctor, and the team by what they manage", async () => {
  const path = `appointments/${inA.visit.id}`;
  const part = async (user: string) => {
    const { status, body } = await get(user, path);
    return status === 200 ? [body.canViewRecords, body.canEdit] : status;
  };
  assert.deepEqual(await part(inA.patient.id), [true, false]);
  assert.deepEqual(await part(inA.login), [true, true]);
  assert.deepEqual(await part(admin), [true, true]);
  assert.deepEqual(await part(await staff(["medical_records"])), [true, true]);
  const desk = await staff(["appointments"]);
  assert.deepEqual(await part(desk), [false, false]);
  assert.equal(await part(await staff(["offers"])), 404);
  assert.equal(await part(await staff(["appointments"], [a.branchB.id])), 404);
  // Someone else's visit, or another clinic's.
  assert.equal(await part(inB.patient.id), 404);
  assert.equal(await part(inB.login), 404);
  assert.equal((await get(admin, `appointments/${elsewhere.visit.id}`)).status, 404);

  // The front desk gets the booking, not what the doctor wrote about it.
  const visit = {
    clinicId: a.id,
    patientId: inA.patient.id,
    doctorId: inA.doctor.id,
    appointmentId: inA.visit.id,
    visitDate: new Date(),
    createdById: inA.login,
    diagnosis: "private-diagnosis",
  };
  await prisma.treatmentRecord.create({ data: visit });
  assert.doesNotMatch(JSON.stringify((await get(desk, path)).body), /private-diagnosis/);
  assert.match(JSON.stringify((await get(admin, path)).body), /private-diagnosis/);
});

test("a patient's page: each part needs its own permission", async () => {
  const path = `patients/${inA.patient.id}`;
  const parts = async (user: string) => {
    const { medical, packages, operations } = (await get(user, path)).body;
    return [medical, packages, operations].map(Boolean);
  };
  assert.deepEqual(await parts(admin), [true, true, true]);
  assert.deepEqual(await parts(await staff(["patients"])), [false, false, false]);
  assert.deepEqual(await parts(await staff(["patients", "medical_records"])), [true, false, false]);
  assert.deepEqual(await parts(await staff(["patients", "patient_packages"])), [
    false,
    true,
    false,
  ]);
  // `patients` is no way into a colleague's account, nor another clinic's patient.
  for (const id of [admin, inA.login, elsewhere.patient.id]) {
    assert.equal((await get(admin, `patients/${id}`)).status, 404);
  }
  assert.equal((await get(await staff(["medical_records"]), path)).status, 403);
});

test("operations: an unknown tab is the open cases; another branch's case isn't found", async () => {
  const [near, far] = await Promise.all(
    [a.branchA.id, a.branchB.id].map((branchId) =>
      prisma.operation.create({
        data: { clinicId: a.id, patientId: inA.patient.id, name: "op", branchId, source: "STAFF" },
      })
    )
  );
  const limited = await staff(["operations"], [a.branchA.id]);
  const list = (await get(limited, "operations?tab=nonsense")).body;
  assert.deepEqual(ids(list.items), [near.id]);
  const all = await get(admin, "operations?tab=all");
  assert.equal(all.body.total, 2);
  assert.equal((await get(limited, `operations/${near.id}`)).status, 200);
  assert.equal((await get(limited, `operations/${far.id}`)).status, 404);
});

test("the inbox: one conversation open, read when it is seen", async () => {
  const conversation = (clinicId: string) =>
    prisma.conversation.create({
      data: {
        clinicId,
        channel: "WHATSAPP",
        messages: { create: { clinicId, senderType: "USER", content: "hello" } },
      },
    });
  const [ours, theirs] = await Promise.all([conversation(a.id), conversation(b.id)]);
  const page = (await get(admin, `inbox?id=${ours.id}`)).body;
  assert.ok(ids(page.conversations).includes(ours.id));
  assert.ok(!ids(page.conversations).includes(theirs.id));
  assert.equal((page.open as Row).id, ours.id);
  assert.equal((page.messages as Row[]).length, 1);
  for (const id of [theirs.id, "nonsense", randomUUID()]) {
    const { status, body } = await get(admin, `inbox?id=${id}`);
    assert.deepEqual([status, body.open, body.messages], [200, null, []]);
  }

  const seen = (id: string, action: string) =>
    api.call(`inbox/conversations/${id}/${action}`, { user: admin, clinic: a, method: "POST" });
  const unread = (id: string) =>
    prisma.message.count({ where: { conversationId: id, isRead: false } });
  assert.equal((await seen(ours.id, "acknowledge")).status, 200);
  assert.equal(await unread(ours.id), 1);
  assert.equal((await seen(ours.id, "read")).status, 200);
  assert.equal(await unread(ours.id), 0);
  for (const action of ["acknowledge", "read"]) {
    assert.equal((await seen(theirs.id, action)).status, 404);
  }
  assert.equal(await unread(theirs.id), 1);
});

test("the doctor's pages are their own", async () => {
  const pages = ["shell", "home", "operations", "profile", "rules", "slots"];
  for (const page of pages) {
    assert.equal((await get(inA.login, `doctor/${page}`)).status, 200, page);
    for (const user of [admin, inA.patient.id, elsewhere.login]) {
      assert.equal((await get(user, `doctor/${page}`)).status, 403, page);
    }
  }
  // A login whose doctor row was deleted has none of them.
  const orphan = (await makeMember(a.id, { role: "DOCTOR" })).id;
  assert.equal((await get(orphan, "doctor/shell")).status, 403);
  const { body } = await get(inA.login, "doctor/profile");
  assert.equal((body.doctor as Row).id, inA.doctor.id);
  const rules = (await get(inA.login, "doctor/rules")).body;
  assert.deepEqual(ids(rules.branches), [a.branchA.id]);
  // A patient they never treated isn't there.
  assert.equal((await get(inA.login, `doctor/patients/${inA.patient.id}`)).status, 200);
  assert.equal((await get(inA.login, `doctor/patients/${inB.patient.id}`)).status, 404);
});

test("the patient's pages: their own, without the questions meant for staff", async () => {
  const home = await get(inA.patient.id, "my/home");
  assert.equal(home.status, 200);
  assert.ok(!JSON.stringify(home.body).includes(inB.visit.id));
  assert.equal((await get(admin, "my/home")).status, 403);
  assert.equal((await get(undefined, "my/profile")).status, 401);
  const question = await makeHealthQuestion(a.id, {});
  await prisma.healthProfileQuestion.update({
    where: { id: question.id },
    data: { audience: "STAFF", label: "staff-only-question" },
  });
  const profile = await get(inA.patient.id, "my/profile");
  assert.equal(profile.status, 200);
  assert.doesNotMatch(JSON.stringify(profile.body), /staff-only-question/);
});

test("the clinic's home page shows what is on sale, and nothing written for the assistant", async () => {
  const { service } = await makeBookableSlot(a);
  const closed = await makeBookableSlot(a);
  await prisma.service.update({
    where: { id: service.id },
    data: { agentNotes: "private-ai-note" },
  });
  await prisma.service.update({ where: { id: closed.service.id }, data: { isActive: false } });
  const { status, body } = await get(undefined, "site");
  assert.equal(status, 200);
  assert.ok(ids(body.services).includes(service.id));
  assert.ok(!ids(body.services).includes(closed.service.id));
  assert.doesNotMatch(JSON.stringify(body), /private-ai-note/);
  // The main site has a page of its own.
  assert.equal((await api.call("site")).status, 404);
  const main = await api.call("site/platform");
  assert.ok((main.body.clinicCount as number) >= 2);
});

test("the platform console is for platform admins", async () => {
  const clinic = `platform/clinics/${a.id}`;
  const tabs = ["", "/info", "/knowledge", "/health-form", "/numbers", "/agents", "/ai", "/units"];
  const pages = [
    "platform/shell",
    "platform/ai",
    "platform/ai?range=custom&from=x&to=y",
    "platform/whatsapp",
    ...tabs.map((tab) => clinic + tab),
  ];
  for (const path of pages) {
    assert.equal((await api.call(path, { user: platformAdmin })).status, 200, path);
    assert.equal((await get(admin, path)).status, 403, path);
    assert.equal((await api.call(path)).status, 401, path);
  }
  for (const tab of tabs) {
    const path = `platform/clinics/${randomUUID()}${tab}`;
    assert.equal((await api.call(path, { user: platformAdmin })).status, 404, tab);
  }
  const info = (await api.call(`${clinic}/info`, { user: platformAdmin })).body;
  const managers = (info.members as unknown as Row[]).filter((m) => m.isAdmin);
  assert.deepEqual(ids(managers), [admin]);
});

test("a clinic without a unit meter yet reads as a new one", async () => {
  const fresh = await makeClinic();
  await prisma.clinicAiCredit.deleteMany({ where: { clinicId: fresh.id } });
  for (const path of [`platform/clinics/${fresh.id}`, `platform/clinics/${fresh.id}/units`]) {
    const { body } = await api.call(path, { user: platformAdmin });
    assert.deepEqual([body.unitBalance, body.lowUnitsThreshold, body.aiEnabled], [0, 50, true]);
  }
});
