import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { encryptSecret } from "@clinica/core/lib/crypto/secret-box";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeMember, makeProfile, type TestClinic } from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";
import { outside } from "../../testing/outside-world";
import { newPhone } from "../../testing/whatsapp";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let admin: string;
let staff: string;
let doctor: string;
let patient: string;
let outsider: string;
let platform: string;
const defaults = { ...outside };

before(async () => {
  api = await startTestApi();
  platform = (await makeProfile({ isPlatformAdmin: true })).id;
});
beforeEach(async () => {
  Object.assign(outside, defaults);
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  staff = (await makeMember(a.id, { role: "STAFF", permissions: ["whatsapp", "team"] })).id;
  doctor = (await makeMember(a.id, { role: "DOCTOR" })).id;
  patient = (await makeMember(a.id, { role: "PATIENT" })).id;
  outsider = (await makeMember(b.id, { role: "ADMIN" })).id;
});
after(() => api.close());

const send = (user: string | undefined, method: string, path: string, body?: unknown, clinic = a) =>
  api.call(`team-assistant/${path}`, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const status = async (...args: Parameters<typeof send>) => (await send(...args)).status;
const member = (userId: string) => prisma.clinicMember.findFirstOrThrow({ where: { userId } });
const settings = () => prisma.staffAssistantSettings.findUnique({ where: { clinicId: a.id } });

/** Has the member's WhatsApp linked, as sending the code would. */
const link = async (userId: string) =>
  prisma.memberWhatsappLink.create({
    data: {
      clinicId: a.id,
      memberId: (await member(userId)).id,
      phone: newPhone(),
      verifiedAt: new Date(),
    },
  });

test("my WhatsApp: a code of my own, and unlinking only mine", async () => {
  await link(admin);
  for (const user of [staff, doctor]) {
    const before = await send(user, "GET", "my-whatsapp");
    assert.deepEqual(
      [before.status, before.body.linked, before.body.pendingCode],
      [200, false, null]
    );
    const { status: code, body } = await send(user, "POST", "my-whatsapp/code");
    assert.equal(code, 200);
    assert.match(String(body.code), /^ربط-\d{6}$/);
    assert.ok(new Date(String(body.expiresAt)) > new Date());
    assert.deepEqual((await send(user, "GET", "my-whatsapp")).body.pendingCode, body);
    assert.equal(await status(user, "DELETE", "my-whatsapp"), 200);
    assert.equal((await send(user, "GET", "my-whatsapp")).body.pendingCode, null);
  }
  assert.equal((await send(admin, "GET", "my-whatsapp")).body.linked, true);
});

test("my WhatsApp is the team's: not a patient, a visitor, or a platform admin", async () => {
  for (const [method, path] of [
    ["GET", "my-whatsapp"],
    ["POST", "my-whatsapp/code"],
    ["DELETE", "my-whatsapp"],
  ]) {
    assert.equal(await status(undefined, method, path), 401);
    for (const user of [patient, outsider, platform]) {
      assert.equal(await status(user, method, path), 403, `${method} ${path}`);
    }
  }
});

test("the settings are the admin's, whatever permissions staff have", async () => {
  const { id } = await member(doctor);
  for (const [method, path, body] of [
    ["PUT", "settings", { enabled: true, batchMinutes: 5 }],
    ["PUT", `members/${id}`, { enabled: true }],
    ["DELETE", `members/${id}/whatsapp`],
    ["PUT", "alerts/NEW_BOOKING/recipients", { memberIds: [id] }],
    ["PUT", "alert-template", { name: "x", languageCode: "ar", variableMap: [] }],
    ["DELETE", "alert-template"],
  ] as const) {
    assert.equal(await status(undefined, method, path, body), 401, path);
    for (const user of [staff, doctor, patient, outsider]) {
      assert.equal(await status(user, method, path, body), 403, path);
    }
  }
  assert.equal(await settings(), null);
});

test("the switch and the batch window, which stays within its range", async () => {
  assert.equal(await status(admin, "PUT", "settings", { enabled: true, batchMinutes: 1e9 }), 200);
  const saved = await settings();
  assert.equal(saved!.enabled, true);
  assert.ok(saved!.batchMinutes < 1e9);
  assert.equal(await status(admin, "PUT", "settings", { enabled: "yes", batchMinutes: 5 }), 400);
  assert.equal(await status(admin, "PUT", "settings", { enabled: true, batchMinutes: "" }), 400);
});

test("a member's assistant and WhatsApp, in this clinic only", async () => {
  const target = await member(staff);
  await link(staff);
  assert.equal(await status(admin, "PUT", `members/${target.id}`, { enabled: true }), 200);
  assert.equal((await member(staff)).assistantEnabled, true);
  // Patients have no assistant, and another clinic's admin no say here.
  const other = await member(patient);
  assert.equal(await status(admin, "PUT", `members/${other.id}`, { enabled: true }), 404);
  assert.equal(await status(outsider, "PUT", `members/${target.id}`, { enabled: false }, b), 404);
  await status(outsider, "DELETE", `members/${target.id}/whatsapp`, undefined, b);
  const links = () => prisma.memberWhatsappLink.count({ where: { memberId: target.id } });
  assert.equal(await links(), 1);
  assert.equal(await status(admin, "DELETE", `members/${target.id}/whatsapp`), 200);
  assert.equal(await links(), 0);
});

test("who is told: only members of the clinic who can receive the event", async () => {
  const ids = await Promise.all([admin, staff, doctor, patient, outsider].map(member));
  const memberIds = ids.map((m) => m.id);
  const routed = async (event: "NEW_BOOKING" | "UNITS_LOW") => {
    const path = `alerts/${event}/recipients`;
    assert.equal(await status(admin, "PUT", path, { memberIds }), 200);
    const rows = await prisma.staffEventRecipient.findMany({ where: { clinicId: a.id, event } });
    return rows.map((r) => r.memberId).sort();
  };
  assert.deepEqual(await routed("NEW_BOOKING"), memberIds.slice(0, 3).sort());
  assert.deepEqual(await routed("UNITS_LOW"), memberIds.slice(0, 2).sort());
  const set = (event: string, body: object) =>
    status(admin, "PUT", `alerts/${event}/recipients`, body);
  assert.equal(await set("ASSIGNMENT", { memberIds }), 422);
  assert.equal(await set("NOPE", { memberIds }), 400);
  assert.equal(await set("NEW_BOOKING", { memberIds: ["x"] }), 400);
  assert.equal(await set("NEW_BOOKING", { memberIds: [] }), 200);
  assert.equal(await prisma.staffEventRecipient.count({ where: { clinicId: a.id } }), 2);
});

test("the alert template: approved on the clinic's account, every field known", async () => {
  const good = { name: "alerts", languageCode: "ar", variableMap: ["alert_count"] };
  const save = (values: object) => status(admin, "PUT", "alert-template", { ...good, ...values });
  assert.equal(await save({}), 404);
  await prisma.whatsappConfig.create({
    data: {
      clinicId: a.id,
      provider: "META_CLOUD",
      phoneNumberId: randomUUID(),
      wabaId: "777",
      accessTokenCipher: encryptSecret("meta-token"),
      webhookToken: randomUUID(),
    },
  });
  const template = (name: string, state: string) => ({
    id: name,
    name,
    language: "ar",
    status: state,
    category: "UTILITY",
    components: [{ type: "BODY", text: "You have {{1}}" }],
  });
  outside.meta = async () => ({
    data: [template("alerts", "APPROVED"), template("new", "PENDING")],
  });
  assert.equal(await save({ name: "new" }), 422);
  assert.equal(await save({ name: "gone" }), 422);
  assert.equal(await save({ variableMap: [] }), 422);
  assert.equal(await save({ variableMap: ["password"] }), 400);
  assert.equal(await save({}), 200);
  let saved = await settings();
  assert.deepEqual(
    [saved!.alertTemplateName, saved!.alertVariableMap, saved!.alertBodyText],
    ["alerts", ["alert_count"], "You have {{1}}"]
  );
  assert.equal(await status(admin, "DELETE", "alert-template"), 200);
  saved = await settings();
  assert.deepEqual([saved!.alertTemplateName, saved!.alertVariableMap], [null, []]);
});

test("the team's chats: admins read them all, with their usage; nobody else does", async () => {
  const chat = async (userId: string | null, clinic = a, kind = "STAFF_ASSISTANT" as const) => {
    const { id } = await prisma.conversation.create({
      data: { clinicId: clinic.id, channel: "WEB", kind, userId },
    });
    const session = await prisma.chatSession.create({
      data: { conversationId: id, clinicId: clinic.id, expiresAt: new Date() },
    });
    const says = (senderType: "USER" | "AGENT", content: string, createdAt: Date) =>
      prisma.message.create({
        data: {
          conversationId: id,
          clinicId: clinic.id,
          sessionId: session.id,
          senderType,
          content,
          createdAt,
        },
      });
    const asked = await says("USER", "how many today?", new Date(Date.now() - 1000));
    const answer = await says("AGENT", "seven", new Date());
    await prisma.aiUsageLog.create({
      data: {
        clinicId: clinic.id,
        sessionId: session.id,
        messageId: answer.id,
        kind: "STAFF_REPLY",
        model: "test",
        inputRatePerM: 0,
        outputRatePerM: 0,
        rawCost: 0,
        unitsCharged: 1,
      },
    });
    return { id, asked, answer };
  };
  const mine = await chat(staff);
  const doctors = await chat(doctor);
  // Left the team, and writes to the patient assistant now.
  const patients = await chat(patient);
  const theirs = await chat(outsider, b);

  type Chat = { id: string; replies: number; units: number; lastMessage: string };
  const page = await send(admin, "GET", `chats?id=${mine.id}`);
  assert.equal(page.status, 200);
  const chats = page.body.chats as Chat[];
  assert.deepEqual(chats.map((c) => c.id).sort(), [mine.id, doctors.id].sort());
  const row = chats.find((c) => c.id === mine.id);
  assert.deepEqual([row?.replies, row?.units, row?.lastMessage], [1, 1, "seven"]);
  const open = page.body.open as { id: string; messages: { id: string }[] };
  assert.deepEqual(
    [open.id, ...open.messages.map((m) => m.id)],
    [mine.id, mine.asked.id, mine.answer.id]
  );

  const before = new URLSearchParams({
    beforeId: mine.answer.id,
    beforeAt: mine.answer.createdAt.toISOString(),
  });
  const older = await send(admin, "GET", `chats/${mine.id}/messages?${before}`);
  assert.deepEqual(
    (older.body.messages as { id: string }[]).map((m) => m.id),
    [mine.asked.id]
  );

  const customer = await prisma.conversation.create({
    data: { clinicId: a.id, channel: "WHATSAPP", whatsappPhone: newPhone() },
  });
  for (const id of [theirs.id, patients.id, customer.id]) {
    assert.equal((await send(admin, "GET", `chats?id=${id}`)).body.open, null);
    assert.equal(await status(admin, "GET", `chats/${id}/messages`), 404);
  }
  for (const user of [staff, doctor, patient, outsider]) {
    assert.equal(await status(user, "GET", "chats"), 403);
    assert.equal(await status(user, "GET", `chats/${mine.id}/messages`), 403);
  }
  assert.equal(await status(platform, "GET", "chats"), 200);
});
