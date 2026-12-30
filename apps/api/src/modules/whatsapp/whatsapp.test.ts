import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { encryptSecret } from "@clinica/core/lib/crypto/secret-box";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeMember, type TestClinic } from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";
import { outside } from "../../testing/outside-world";
import { newPhone } from "../../testing/whatsapp";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let admin: string;
/** Holds `whatsapp`, in branch A only. */
let limited: string;
let inbox: string;
let reader: string;
let outsider: string;
const defaults = { ...outside };
/** What the Evolution server was asked to do. */
let asked: { path: string; body: Record<string, unknown> }[];

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  const staff = async (permission: string, branchIds?: string[]) =>
    (await makeMember(a.id, { role: "STAFF", permissions: [permission], branchIds })).id;
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  limited = await staff("whatsapp", [a.branchA.id]);
  inbox = await staff("messages");
  reader = await staff("appointments");
  outsider = (await makeMember(b.id, { role: "ADMIN" })).id;
});
beforeEach(async () => {
  asked = [];
  Object.assign(outside, defaults, {
    evolution: async (path: string, body: Record<string, unknown>) => {
      asked.push({ path, body });
      if (path === "/instance/create")
        return { qrcode: { base64: "UVI=", pairingCode: "ABCD1234" } };
      return {};
    },
  });
  // Children first, so each test starts with no numbers.
  await prisma.conversation.deleteMany({ where: { clinicId: a.id } });
  await prisma.whatsappConfig.deleteMany({ where: { clinicId: a.id } });
  await prisma.clinicAppointmentTemplate.deleteMany({ where: { clinicId: a.id } });
});
after(() => api.close());

const send = (user: string, method: string, path: string, body?: unknown, clinic = a) =>
  api.call(`whatsapp/${path}`, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const status = async (...args: Parameters<typeof send>) => (await send(...args)).status;

const makeNumber = (values: object = {}, clinicId = a.id) =>
  prisma.whatsappConfig.create({
    data: {
      clinicId,
      provider: "EVOLUTION",
      evolutionInstanceName: `wa-${randomUUID()}`,
      webhookToken: randomUUID(),
      ...values,
    },
  });
const makeOfficial = (clinicId = a.id) =>
  prisma.whatsappConfig.create({
    data: {
      clinicId,
      provider: "META_CLOUD",
      phoneNumberId: randomUUID(),
      wabaId: `waba-${clinicId}`,
      accessTokenCipher: encryptSecret("meta-token"),
      webhookToken: randomUUID(),
    },
  });
const number = (id: string) => prisma.whatsappConfig.findUnique({ where: { id } });

/** A conversation with one message through the number. */
async function talk(whatsappConfigId: string) {
  const conversation = await prisma.conversation.create({
    data: { clinicId: a.id, channel: "WHATSAPP", whatsappPhone: newPhone() },
  });
  const from = { clinicId: a.id, conversationId: conversation.id, whatsappConfigId };
  await prisma.message.create({ data: { ...from, senderType: "USER", content: "hi" } });
  return conversation.id;
}

// ─── Numbers ──────────────────────────────────────────────────────────────────

test("linking a new number: a QR and a code, and its events come back to this clinic", async () => {
  const res = await send(admin, "POST", "numbers", { phone: "+20 100 123", branchId: null });
  assert.equal(res.status, 201, String(res.body.error));
  const row = await number(String(res.body.configId));
  assert.deepEqual(res.body, {
    configId: row!.id,
    qrDataUrl: "data:image/png;base64,UVI=",
    pairingCode: "ABCD1234",
  });
  assert.deepEqual([row!.clinicId, row!.isPrimary, row!.branchId], [a.id, true, null]);
  const created = asked.find((c) => c.path === "/instance/create")!.body;
  assert.equal(created.number, "20100123");
  assert.ok((created.webhook as { url: string }).url.endsWith(row!.webhookToken));
});

test("a number that could not be linked leaves nothing behind", async () => {
  outside.evolution = async () => {
    throw new Error("down");
  };
  const res = await send(admin, "POST", "numbers", {});
  assert.equal(res.status, 422);
  assert.match(String(res.body.error), /تعذّر الاتصال بخادم واتساب/);
  assert.equal(await prisma.whatsappConfig.count({ where: { clinicId: a.id } }), 0);
});

test("a member of one branch links and manages that branch's numbers only", async () => {
  const linked = await send(limited, "POST", "numbers", {});
  assert.equal(linked.status, 201, String(linked.body.error));
  const mine = String(linked.body.configId);
  assert.equal((await number(mine))!.branchId, a.branchA.id);
  assert.equal(await status(limited, "POST", "numbers", { branchId: a.branchB.id }), 422);

  const others = [
    (await makeNumber({ branchId: a.branchB.id })).id,
    (await makeNumber()).id, // the whole clinic's
  ];
  for (const id of others) {
    assert.equal(await status(limited, "GET", `numbers/${id}/status`), 404);
    assert.equal(await status(limited, "DELETE", `numbers/${id}`), 404);
  }
  assert.equal(await status(limited, "PUT", `numbers/${mine}/primary`), 422);
  assert.equal(await status(limited, "PUT", `numbers/${mine}/branch`, { branchId: null }), 422);
  const toB = { branchId: a.branchB.id };
  assert.equal(await status(limited, "PUT", `numbers/${mine}/branch`, toB), 422);
  assert.equal((await number(mine))!.branchId, a.branchA.id);
});

test("every number route: refused without the permission, 404 for another clinic's", async () => {
  const theirs = (await makeNumber({}, b.id)).id;
  const ours = (await makeNumber()).id;
  const routes: [string, string, object?][] = [
    ["POST", "/link", {}],
    ["GET", "/status"],
    ["POST", "/history-sync", { mode: "fresh" }],
    ["DELETE", "/history-sync"],
    ["POST", "/disconnect"],
    ["GET", "/removal-impact"],
    ["PUT", "/primary"],
    ["PUT", "/branch", { branchId: null }],
    ["DELETE", ""],
  ];
  for (const [method, path, body] of routes) {
    const name = `${method} ${path}`;
    for (const user of [inbox, reader, outsider]) {
      assert.equal(await status(user, method, `numbers/${ours}${path}`, body), 403, name);
    }
    assert.equal(await status(admin, method, `numbers/${theirs}${path}`, body), 404, name);
    assert.equal(await status(admin, method, `numbers/nonsense${path}`, body), 404, name);
  }
  assert.equal(await status(inbox, "POST", "numbers", {}), 403);
  assert.ok((await number(ours)) && (await number(theirs)));
  assert.deepEqual(asked, []);
});

test("status: the QR while linking, then the phone, which is remembered", async () => {
  const { id } = await makeNumber();
  let state = "connecting";
  outside.evolution = async (path) => {
    if (path.startsWith("/instance/connectionState/")) return { instance: { state } };
    if (path.startsWith("/instance/connect/")) return { base64: "UVI=" };
    return [{ ownerJid: "20100777:1@s.whatsapp.net", profileName: "Clinic" }];
  };
  const linking = await send(admin, "GET", `numbers/${id}/status`);
  assert.deepEqual(linking.body, {
    status: {
      state: "connecting",
      qrDataUrl: "data:image/png;base64,UVI=",
      phone: null,
      profileName: null,
      historyUpload: null,
    },
    sync: null,
  });
  state = "open";
  const { body } = await send(admin, "GET", `numbers/${id}/status`);
  assert.equal((body.status as { phone: string }).phone, "20100777");
  assert.equal((await number(id))!.phone, "20100777");

  outside.evolution = async () => {
    throw new Error("down");
  };
  assert.equal(await status(admin, "GET", `numbers/${id}/status`), 422);
});

test("history import: started, stopped, continued", async () => {
  const { id } = await makeNumber();
  const path = `numbers/${id}/history-sync`;
  const state = (res: { body: object }) => (res.body as { state: { status: string } }).state.status;
  assert.equal(await status(admin, "DELETE", path), 404);
  assert.equal(await status(admin, "POST", path, { mode: "resume" }), 422);
  assert.equal(await status(admin, "POST", path, { mode: "other" }), 400);
  assert.equal(state(await send(admin, "POST", path, { mode: "fresh" })), "RUNNING");
  assert.equal(await status(admin, "POST", path, { mode: "fresh" }), 422);
  assert.equal(state(await send(admin, "DELETE", path)), "STOPPED");
  assert.equal(state(await send(admin, "POST", path, { mode: "resume" })), "RUNNING");
  // Not left for another test file's jobs to pick up.
  await send(admin, "DELETE", path);
  const official = await makeOfficial();
  const other = `numbers/${official.id}/history-sync`;
  assert.equal(await status(admin, "POST", other, { mode: "fresh" }), 404);
});

test("unlinking keeps the conversations; deleting says what goes, and takes it", async () => {
  const [main, second] = [await makeNumber({ isPrimary: true }), await makeNumber()];
  const conversation = await talk(main.id);
  const off = await send(admin, "POST", `numbers/${main.id}/disconnect`);
  assert.deepEqual([off.status, off.body], [200, { outcome: "unlinked" }]);
  assert.ok((await number(main.id))!.unlinkedAt);
  assert.equal((await number(second.id))!.isPrimary, true);
  assert.equal(await prisma.message.count({ where: { conversationId: conversation } }), 1);
  assert.equal(await status(admin, "PUT", `numbers/${main.id}/primary`), 422);

  const impact = await send(admin, "GET", `numbers/${main.id}/removal-impact`);
  assert.deepEqual(impact.body, { messages: 1, conversations: 1, conversationsDeleted: 1 });
  assert.equal(await status(admin, "DELETE", `numbers/${main.id}`), 200);
  assert.equal(await number(main.id), null);
  assert.equal(await prisma.conversation.count({ where: { id: conversation } }), 0);

  const empty = await send(admin, "POST", `numbers/${second.id}/disconnect`);
  assert.deepEqual(empty.body, { outcome: "removed" });
});

test("main number and branch", async () => {
  const [first, second] = [await makeNumber({ isPrimary: true }), await makeNumber()];
  assert.equal(await status(admin, "PUT", `numbers/${second.id}/primary`), 200);
  assert.equal((await number(first.id))!.isPrimary, false);
  assert.equal((await number(second.id))!.isPrimary, true);

  const move = (branchId: unknown) =>
    status(admin, "PUT", `numbers/${first.id}/branch`, { branchId });
  assert.equal(await move(a.branchB.id), 200);
  assert.equal((await number(first.id))!.branchId, a.branchB.id);
  assert.equal(await move(b.branchA.id), 422);
  assert.equal(await move("x"), 400);
  // Left out is not the same as "the whole clinic".
  assert.equal(await move(undefined), 400);
  assert.equal(await move(null), 200);
  assert.equal((await number(first.id))!.branchId, null);
});

// ─── Templates and reminders ──────────────────────────────────────────────────

const template = (name: string, text: string, state = "APPROVED") => ({
  id: name,
  name,
  status: state,
  category: "UTILITY",
  language: "ar",
  components: [
    { type: "BODY", text },
    { type: "FOOTER", text: "bye" },
  ],
});

test("the Meta templates: for the inbox and WhatsApp settings, from the clinic's account", async () => {
  assert.equal(await status(admin, "GET", "templates"), 404);
  await makeOfficial();
  let call: unknown[] = [];
  outside.meta = async (...args) => {
    call = args;
    return { data: [template("visit", "Hi {{1}}")] };
  };
  for (const user of [admin, inbox, limited]) {
    const res = await send(user, "GET", "templates");
    assert.equal(res.status, 200, String(res.body.error));
    const [found] = res.body as unknown as { name: string; variableCount: number }[];
    assert.deepEqual([found.name, found.variableCount], ["visit", 1]);
    assert.ok(!JSON.stringify(res.body).includes("meta-token"));
  }
  assert.match(String(call[0]), new RegExp(`/waba-${a.id}/message_templates$`));
  assert.equal(call[1], "Bearer meta-token");
  assert.equal(await status(reader, "GET", "templates"), 403);
  assert.equal(await status(outsider, "GET", "templates"), 403);
  outside.meta = async () => {
    throw new Error("down");
  };
  assert.equal(await status(admin, "GET", "templates"), 422);
});

const reminders = async (user = admin, clinic = a) =>
  (await send(user, "GET", "reminders", undefined, clinic)).body as unknown as Record<
    string,
    unknown
  >[];

test("a reminder on an official number: approved templates only, every field filled", async () => {
  const path = "reminders/CONFIRM_REMINDER/template";
  const good = {
    templateName: "visit",
    languageCode: "ar",
    variableMap: ["patient_name"],
    enabled: true,
    leadMinutes: 120.4,
  };
  assert.equal(await status(admin, "PUT", path, good), 404);
  await makeOfficial();
  outside.meta = async () => ({
    data: [template("visit", "Hi {{1}}"), template("new", "Hi {{1}}", "PENDING")],
  });
  const save = (values: object) => status(admin, "PUT", path, { ...good, ...values });
  assert.equal(await save({ templateName: "gone" }), 422);
  assert.equal(await save({ templateName: "new" }), 422);
  assert.equal(await save({ variableMap: [] }), 422);
  assert.equal(await save({ variableMap: ["password"] }), 400);
  assert.equal(await save({ leadMinutes: -1 }), 400);
  assert.equal(await save({ leadMinutes: 1e12 }), 400);
  assert.deepEqual(await reminders(), []);

  assert.equal(await save({}), 200);
  const [row] = await reminders();
  assert.deepEqual(
    [row.purpose, row.templateName, row.bodyText, row.leadMinutes, row.delayMinutes, row.enabled],
    ["CONFIRM_REMINDER", "visit", "Hi {{1}}", 120, 120, true]
  );
  assert.equal(await save({ enabled: false }), 200);
  assert.deepEqual(
    (await reminders()).map((r) => r.enabled),
    [false]
  );
});

test("a reminder in the clinic's words: needs a WhatsApp Web number and known fields", async () => {
  const path = "reminders/FEEDBACK_REQUEST/text";
  const save = (bodyText: string, user = admin) =>
    send(user, "PUT", path, { bodyText, enabled: true, delayMinutes: 30 });
  await makeOfficial();
  assert.equal((await save("hi")).status, 404);
  await makeNumber();
  assert.equal((await save("  ")).status, 400);
  assert.equal((await save("x".repeat(4097))).status, 400);
  const unknown = await save("hi {{secret}}");
  assert.equal(unknown.status, 400);
  assert.match(String(unknown.body.error), /\{\{secret\}\}/);

  assert.equal((await save(" hi {{patient_name}} ")).status, 200);
  const [row] = await reminders();
  assert.deepEqual([row.bodyText, row.delayMinutes], ["hi {{patient_name}}", 30]);
});

test("reminders: each clinic its own, and only with the permission", async () => {
  const mine = { purpose: "CONFIRM_REMINDER", templateName: "x", languageCode: "ar" } as const;
  for (const clinicId of [a.id, b.id]) {
    await prisma.clinicAppointmentTemplate.create({ data: { clinicId, ...mine } });
  }
  for (const user of [inbox, reader, outsider]) {
    assert.equal(await status(user, "GET", "reminders"), 403);
    assert.equal(await status(user, "DELETE", "reminders/CONFIRM_REMINDER"), 403);
    const text = { bodyText: "x", enabled: true };
    assert.equal(await status(user, "PUT", "reminders/CONFIRM_REMINDER/text", text), 403);
  }
  assert.equal(await status(admin, "DELETE", "reminders/nonsense"), 400);
  assert.equal(await status(admin, "DELETE", "reminders/CONFIRM_REMINDER"), 200);
  assert.equal((await reminders()).length, 0);
  assert.equal((await reminders(outsider, b)).length, 1);
});
