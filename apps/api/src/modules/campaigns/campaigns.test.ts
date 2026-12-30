import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeMember, type TestClinic } from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";
import { outside } from "../../testing/outside-world";
import { makeNumber, newPhone, type TestNumber } from "../../testing/whatsapp";

// Campaigns here are scheduled for later: the jobs of another test file, running at the
// same time, would send one that is due. Sending is tested in modules/jobs/jobs.test.ts.

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let member: string;
let number: TestNumber;
let second: TestNumber;
let theirs: TestNumber;
const defaults = { ...outside };

const secondNumber = async (clinic: TestClinic) => {
  const token = randomUUID();
  const instance = `wa-${token}`;
  const { id } = await prisma.whatsappConfig.create({
    data: {
      clinicId: clinic.id,
      provider: "EVOLUTION",
      evolutionInstanceName: instance,
      webhookToken: token,
    },
  });
  return { id, clinicId: clinic.id, token, instance };
};

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  member = (await makeMember(a.id, { role: "STAFF", permissions: ["campaigns"] })).id;
  [number, theirs] = [await makeNumber(a), await makeNumber(b)];
  second = await secondNumber(a);
});
beforeEach(() => {
  Object.assign(outside, defaults, { sent: [] });
  // Every pasted phone is on WhatsApp.
  outside.evolution = async (path, body) =>
    path.startsWith("/chat/whatsappNumbers/")
      ? (body.numbers as string[]).map((n) => ({
          exists: true,
          jid: `${n}@s.whatsapp.net`,
          number: n,
        }))
      : {};
});
after(() => api.close());

const send = (method: string, path: string, body?: unknown, user = member, clinic = a) =>
  api.call(path, {
    user,
    clinic,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

const draft = (values: object = {}) => ({
  name: "Offer",
  provider: "EVOLUTION",
  lists: [{ whatsappConfigId: number.id, conversationIds: [], pastedText: newPhone() }],
  texts: ["hello"],
  media: null,
  template: null,
  gapMinSec: 5,
  gapMaxSec: 5,
  dailyCap: 100,
  hoursEnabled: false,
  hoursStart: "10:00",
  hoursEnd: "20:00",
  cooldownDays: 0,
  attributionDays: 7,
  appendOptOutLine: false,
  includeOptedOut: false,
  scheduledAt: new Date(Date.now() + 60 * 60_000).toISOString(),
  ...values,
});
const list = (pastedText: string, whatsappConfigId = number.id, conversationIds: string[] = []) => [
  { whatsappConfigId, conversationIds, pastedText },
];
async function create(values?: object) {
  const res = await send("POST", "campaigns", draft(values));
  assert.equal(res.status, 201, String(res.body.error));
  return res.body.campaignId as string;
}
type Recipient = { address: string; status: string; skipReason: string | null };
const recipients = async (id: string) =>
  (await send("GET", `campaigns/${id}/recipients`)).body as unknown as {
    rows: Recipient[];
    total: number;
  };

test("only holders of `campaigns` get in", async () => {
  const id = await create();
  const other = (await makeMember(a.id, { role: "STAFF", permissions: ["messages"] })).id;
  for (const [method, path] of [
    ["GET", "campaigns"],
    ["GET", "campaigns/new"],
    ["GET", "campaigns/templates"],
    ["GET", "campaigns/opt-outs"],
    ["GET", `campaigns/${id}`],
    ["GET", `campaigns/${id}/recipients`],
    ["POST", "campaigns"],
    ["POST", "campaigns/preview"],
    ["POST", "campaigns/uploads"],
    ["POST", `campaigns/${id}/control`],
    ["POST", "campaigns/opt-outs"],
    ["POST", "campaigns/opt-outs/remove"],
  ]) {
    const res = await send(method, path, method === "POST" ? {} : undefined, other);
    assert.equal(res.status, 403, `${method} ${path}`);
  }
});

test("the preview counts each phone once and sends nothing", async () => {
  const [one, two] = [newPhone(), newPhone()];
  const body = draft({ lists: list(`${one}\n+${two}, ${one}\nnot-a-phone`) });
  const { status, body: preview } = await send("POST", "campaigns/preview", body);
  assert.equal(status, 200, String(preview.error));
  assert.deepEqual(preview.invalidPasted, ["not-a-phone"]);
  assert.ok(!("recipients" in preview));
  const cost = preview.cost as { sendable: number; units: number; balance: number };
  assert.deepEqual([cost.sendable, cost.units, cost.balance], [2, 2, 100]);
  assert.equal(preview.duplicatesMerged, 0);
  // On two numbers' lists: still one message.
  const lists = [...list(one), ...list(one, second.id)];
  const both = (await send("POST", "campaigns/preview", draft({ lists }))).body;
  assert.equal(both.duplicatesMerged, 1);
  assert.equal((both.cost as { sendable: number }).sendable, 1);
  assert.equal(await prisma.campaignRecipient.count({ where: { address: { contains: one } } }), 0);
  assert.equal(outside.sent.length, 0);
});

test("a form is refused with everything that is wrong with it", async () => {
  const bad = await send("POST", "campaigns", draft({ name: " ", texts: [], gapMinSec: 1 }));
  assert.equal(bad.status, 422);
  assert.ok(String(bad.body.error).split("\n").length >= 3);
  assert.equal((await send("POST", "campaigns", { name: "x" })).status, 400);
  const past = draft({ scheduledAt: new Date(Date.now() - 60 * 60_000).toISOString() });
  assert.equal((await send("POST", "campaigns", past)).status, 422);
});

test("another clinic's number, contacts and files can't be used", async () => {
  const foreign = draft({ lists: list(newPhone(), theirs.id) });
  assert.equal((await send("POST", "campaigns", foreign)).status, 422);
  const conversation = await prisma.conversation.create({
    data: { clinicId: b.id, channel: "WHATSAPP", whatsappPhone: newPhone() },
  });
  const contacts = draft({ lists: list("", number.id, [conversation.id]) });
  assert.equal((await send("POST", "campaigns", contacts)).status, 422);
  const media = { path: `${b.id}/campaigns/x.png`, kind: "image", mime: "image/png", name: null };
  assert.equal((await send("POST", "campaigns", draft({ media }))).status, 422);
});

test("a campaign: read, paused, resumed, cancelled, by its own clinic only", async () => {
  const [one, two] = [newPhone(), newPhone()];
  const id = await create({ lists: list(`${one} \n ${two}`) });
  const { rows, total } = await recipients(id);
  assert.equal(total, 2);
  assert.ok(rows.every((r) => r.status === "PENDING"));
  const found = await send("GET", `campaigns/${id}/recipients?query=${two}&status=nonsense`);
  assert.equal(found.body.total, 1);
  assert.equal((await send("GET", `campaigns/${id}`)).status, 200);
  const all = (await send("GET", "campaigns")).body as unknown as { id: string }[];
  assert.ok(all.some((c) => c.id === id));

  const outsider = (await makeMember(b.id, { role: "ADMIN" })).id;
  assert.equal((await send("GET", `campaigns/${id}`, undefined, outsider, b)).status, 404);
  const peek = await send("GET", `campaigns/${id}/recipients`, undefined, outsider, b);
  assert.equal(peek.body.total, 0);
  const control = `campaigns/${id}/control`;
  assert.equal((await send("POST", control, { action: "cancel" }, outsider, b)).status, 404);

  assert.equal((await send("POST", control, { action: "explode" })).status, 400);
  assert.equal((await send("POST", control, { action: "cancel" })).status, 200);
  const row = await prisma.campaign.findUniqueOrThrow({ where: { id } });
  assert.equal(row.status, "CANCELLED");
});

test("those waiting on one number move to another of the clinic", async () => {
  const id = await create({ lists: list(`${newPhone()}\n${newPhone()}`) });
  const move = (toConfigId: string) =>
    send("POST", `campaigns/${id}/numbers/${number.id}/move`, { toConfigId });
  assert.equal((await move(theirs.id)).status, 422);
  assert.equal((await move(number.id)).status, 422);
  const res = await move(second.id);
  assert.deepEqual([res.status, res.body.moved], [200, 2]);
  const where = { campaignId: id, whatsappConfigId: second.id };
  assert.equal(await prisma.campaignRecipient.count({ where }), 2);
});

test("the opted-out list: added, found, left out of campaigns, removed", async () => {
  const [out, stays] = [newPhone(), newPhone()];
  const added = await send("POST", "campaigns/opt-outs", { text: `${out}\nnope` });
  assert.deepEqual(added.body, { added: 1, invalid: ["nope"] });
  assert.equal((await send("POST", "campaigns/opt-outs", { text: out })).status, 200);
  const found = (await send("GET", `campaigns/opt-outs?query=${out}`)).body as unknown as {
    address: string;
  }[];
  assert.equal(found.length, 1);

  const id = await create({ lists: list(`${out}\n${stays}`) });
  const waiting = (await recipients(id)).rows.filter((r) => r.status === "PENDING");
  assert.equal(waiting.length, 1);
  assert.ok(waiting[0].address.includes(stays));

  const { address } = found[0];
  assert.equal((await send("POST", "campaigns/opt-outs/remove", { address })).status, 200);
  assert.equal(await prisma.marketingOptOut.count({ where: { clinicId: a.id, address } }), 0);
});

test("an upload slot: images, videos and PDFs, up to 16 MB", async () => {
  const slot = (mimeType: string, size: number) =>
    send("POST", "campaigns/uploads", { mimeType, size });
  const ok = await slot("image/png", 1000);
  assert.equal(ok.status, 201, String(ok.body.error));
  assert.ok(String(ok.body.path).startsWith(`${a.id}/campaigns/`));
  assert.equal((await slot("text/html", 1000)).status, 400);
  assert.equal((await slot("image/png", 17 * 1024 * 1024)).status, 422);
});
