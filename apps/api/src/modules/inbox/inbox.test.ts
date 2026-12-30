import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import { notifyAiEscalation } from "@clinica/core/server/services/staff/notifications";
import { STAFF_VOICE_PLACEHOLDER } from "@clinica/core/server/services/staffReplies";
import { makeClinic, makeMember, makeProfile, type TestClinic } from "@clinica/core/testing/db";
import { startFakeS3 } from "@clinica/core/testing/s3";
import { startTestApi, type TestApi } from "../../testing/api";
import { outside } from "../../testing/outside-world";
import { newPhone } from "../../testing/whatsapp";

let api: TestApi;
let s3: Awaited<ReturnType<typeof startFakeS3>>;
let a: TestClinic;
let b: TestClinic;
let admin: string;
let agent: string;
/** Works in branch A only, so sees its number and the clinic-level ones. */
let branchAgent: string;
let numberA: string;
let numberB: string;
const defaults = { ...outside };

const makeNumber = async (clinic: TestClinic, branchId: string | null, provider = "EVOLUTION") =>
  (
    await prisma.whatsappConfig.create({
      data: {
        clinicId: clinic.id,
        branchId,
        provider: provider as "EVOLUTION" | "META_CLOUD",
        ...(provider === "EVOLUTION" && { evolutionInstanceName: `wa-${randomUUID()}` }),
        webhookToken: randomUUID(),
      },
    })
  ).id;

before(async () => {
  s3 = await startFakeS3();
  Object.assign(process.env, s3.env());
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  const staff = async (branchIds?: string[]) =>
    (await makeMember(a.id, { role: "STAFF", permissions: ["messages"], branchIds })).id;
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  agent = await staff();
  branchAgent = await staff([a.branchA.id]);
  numberA = await makeNumber(a, a.branchA.id);
  numberB = await makeNumber(a, a.branchB.id);
});
beforeEach(() => {
  Object.assign(outside, defaults, { sent: [], prompts: [] });
});
after(async () => {
  await api.close();
  await s3.close();
});

const send = (user: string, method: string, path: string, body?: unknown) =>
  api.call(`inbox/${path}`, {
    user,
    clinic: a,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

/** A patient's WhatsApp conversation, with one message to that number. */
async function makeChat(clinic = a, whatsappConfigId: string | null = numberA) {
  const { id } = await prisma.conversation.create({
    data: { clinicId: clinic.id, channel: "WHATSAPP", whatsappPhone: newPhone() },
  });
  const message = await prisma.message.create({
    data: {
      conversationId: id,
      clinicId: clinic.id,
      senderType: "USER",
      content: "hello",
      whatsappConfigId,
      whatsappMessageId: `in-${randomUUID()}`,
    },
  });
  return { id, message };
}

/** What the browser does before sending a file. */
async function upload(chat: string, content: string, mimeType: string) {
  const size = Buffer.byteLength(content);
  const slot = await send(agent, "POST", `conversations/${chat}/uploads`, { mimeType, size });
  assert.equal(slot.status, 201);
  const { url, path, contentType } = slot.body as Record<string, string>;
  const headers = { "content-type": contentType };
  assert.equal((await fetch(url, { method: "PUT", body: content, headers })).status, 200);
  return path;
}

const reply = (id: string) => prisma.message.findUniqueOrThrow({ where: { id } });

// ─── Who sees what ───────────────────────────────────────────────────────────

test("only holders of `messages` get in", async () => {
  const chat = await makeChat();
  const other = (await makeMember(a.id, { role: "STAFF", permissions: ["patients"] })).id;
  const doctor = (await makeMember(a.id, { role: "DOCTOR" })).id;
  const patient = (await makeMember(a.id, { role: "PATIENT" })).id;
  const stranger = (await makeMember(b.id, { role: "ADMIN" })).id;
  for (const user of [other, doctor, patient, stranger]) {
    for (const [method, path, body] of [
      ["GET", "conversations"],
      ["GET", `conversations/${chat.id}/messages`],
      ["POST", `conversations/${chat.id}/messages`, { content: "x" }],
      ["POST", `messages/${chat.message.id}/retry`],
    ] as const) {
      assert.equal((await send(user, method, path, body)).status, 403, `${method} ${path}`);
    }
  }
  assert.equal((await api.call("inbox/conversations", { clinic: a })).status, 401);
});

test("the list, a conversation and its messages", async () => {
  const chat = await makeChat();
  const list = await send(agent, "GET", "conversations?show=unread");
  const row = (list.body as unknown as { id: string; lastMessage: string }[]).find(
    (c) => c.id === chat.id
  );
  assert.equal(row?.lastMessage, "hello");
  const { body } = await send(agent, "GET", `conversations/${chat.id}`);
  assert.equal(body.lastInboundAt, chat.message.createdAt.toISOString());
  const messages = await send(agent, "GET", `conversations/${chat.id}/messages`);
  assert.deepEqual(
    (messages.body.messages as { id: string }[]).map((m) => m.id),
    [chat.message.id]
  );
  assert.equal(messages.body.hasOlder, false);
  // Express turns a repeated query into a list.
  assert.equal((await send(agent, "GET", "conversations?show=a&show=b")).status, 400);
});

test("a thread is read in pages, and by one number", async () => {
  const chat = await makeChat();
  const start = chat.message.createdAt.getTime() + 1000;
  // Two at the same moment, where one page ends: neither may be lost or shown twice.
  await prisma.message.createMany({
    data: Array.from({ length: 130 }, (_, i) => ({
      conversationId: chat.id,
      clinicId: a.id,
      senderType: "USER" as const,
      content: `m${i}`,
      whatsappConfigId: i % 10 ? numberA : numberB,
      createdAt: new Date(start + Math.floor(i / 2) * 1000),
    })),
  });
  type Page = { messages: { id: string; createdAt: string }[]; hasOlder: boolean };
  const page = async (query = "") =>
    (await send(admin, "GET", `conversations/${chat.id}/messages${query}`)).body as unknown as Page;
  const seen: string[] = [];
  let next = await page();
  assert.ok(next.hasOlder && next.messages.length < 131);
  for (;;) {
    seen.unshift(...next.messages.map((m) => m.id));
    if (!next.hasOlder) break;
    const [oldest] = next.messages;
    const before = new URLSearchParams({ beforeId: oldest.id, beforeAt: oldest.createdAt });
    next = await page(`?${before}`);
  }
  assert.equal(seen.length, 131);
  assert.equal(new Set(seen).size, 131);
  assert.equal(seen[0], chat.message.id);
  assert.equal((await page(`?whatsappConfigId=${numberB}`)).messages.length, 13);
  const bad = `conversations/${chat.id}/messages?beforeId=x`;
  assert.equal((await send(admin, "GET", bad)).status, 400);
});

test("a chat routed to a branch is seen by its staff, and can be moved", async () => {
  const chat = await makeChat(a, null);
  const path = `conversations/${chat.id}`;
  const routing = `${path}/routing`;
  assert.equal((await send(branchAgent, "GET", path)).status, 404);
  assert.equal((await send(admin, "PUT", routing, { branchId: a.branchA.id })).status, 422);

  await prisma.clinic.update({ where: { id: a.id }, data: { branchRouting: true } });
  try {
    const agents = await Promise.all(
      [a.branchA.id, a.branchB.id].map((branchId) =>
        prisma.aiAgent.create({
          data: {
            clinicId: a.id,
            name: `Agent ${branchId}`,
            alwaysOn: true,
            scope: "BRANCHES",
            branches: { create: { branchId, clinicId: a.id } },
          },
        })
      )
    );
    assert.equal(agents.length, 2);
    assert.equal((await send(admin, "PUT", routing, { branchId: b.branchA.id })).status, 422);
    assert.equal((await send(branchAgent, "PUT", routing, { branchId: null })).status, 404);
    const moved = await send(admin, "PUT", routing, { branchId: a.branchA.id });
    assert.equal(moved.status, 200, String(moved.body.error));
    const state = (await send(admin, "GET", routing)).body;
    assert.equal(state.enabled, true);
    const row = await prisma.conversation.findUniqueOrThrow({ where: { id: chat.id } });
    assert.equal(row.routedBranchId, a.branchA.id);

    // What is said from now on is that branch's.
    const said = await send(admin, "POST", `${path}/messages`, { content: "hi" });
    assert.equal(said.status, 201, String(said.body.error));
    const [last] = await prisma.message.findMany({
      where: { conversationId: chat.id },
      orderBy: { createdAt: "desc" },
      take: 1,
    });
    assert.equal(last.branchId, a.branchA.id);
    assert.equal((await send(branchAgent, "GET", path)).status, 200);
  } finally {
    await prisma.clinic.update({ where: { id: a.id }, data: { branchRouting: false } });
    await prisma.aiAgent.deleteMany({ where: { clinicId: a.id, scope: "BRANCHES" } });
  }
});

test("all of a conversation's escalations are closed at once, by who may see it", async () => {
  const chat = await makeChat(a, numberB);
  const { id: sessionId } = await prisma.chatSession.create({
    data: {
      conversationId: chat.id,
      clinicId: a.id,
      expiresAt: new Date(Date.now() + 60 * 60_000),
    },
  });
  const open = { clinicId: a.id, conversationId: chat.id, sessionId };
  await prisma.escalation.createMany({ data: [open, open] });
  const path = `conversations/${chat.id}/escalations/resolve`;
  assert.equal((await send(branchAgent, "POST", path)).status, 422);
  assert.equal((await send(agent, "POST", path)).status, 200);
  const rows = await prisma.escalation.findMany({ where: { conversationId: chat.id } });
  assert.ok(rows.length === 2 && rows.every((e) => e.resolvedAt && e.resolvedById === agent));
  assert.equal((await send(agent, "POST", path)).status, 422);
});

test("clearing the AI's memory is a testing tool, off by default", async () => {
  const chat = await makeChat();
  const res = await send(admin, "POST", `conversations/${chat.id}/clear-ai-context`);
  assert.equal(res.status, 404);
  const row = await prisma.conversation.findUniqueOrThrow({ where: { id: chat.id } });
  assert.equal(row.contextClearedAt, null);
});

test("a file still only on WhatsApp is fetched on demand, by who may see it", async () => {
  const chat = await makeChat(a, numberB);
  const remote = await prisma.message.create({
    data: {
      conversationId: chat.id,
      clinicId: a.id,
      senderType: "USER",
      content: "[صورة]",
      whatsappConfigId: numberB,
      whatsappMessageId: `in-${randomUUID()}`,
      metadata: { media: { kind: "image", mime: "image/png", remote: true } },
    },
  });
  const path = `messages/${remote.id}/media`;
  outside.evolution = async () => ({
    base64: Buffer.from("png").toString("base64"),
    mimetype: "image/png",
  });
  assert.equal((await send(branchAgent, "POST", path)).status, 404);
  const res = await send(agent, "POST", path);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const saved = await prisma.message.findUniqueOrThrow({ where: { id: remote.id } });
  const { media } = saved.metadata as { media: { storagePath?: string; remote?: boolean } };
  assert.ok(media.storagePath && !media.remote);
});

test("another clinic's conversation, another branch's and a team assistant chat are out of reach", async () => {
  const theirs = await makeChat(b, null);
  const branchB = await makeChat(a, numberB);
  const assistant = await prisma.conversation.create({
    data: { clinicId: a.id, channel: "WEB", kind: "STAFF_ASSISTANT", userId: admin },
  });
  const cases: [string, string][] = [
    [admin, theirs.id],
    [branchAgent, branchB.id],
    [agent, assistant.id],
    [agent, randomUUID()],
  ];
  const label = await send(agent, "POST", "labels", { name: randomUUID(), color: "red" });
  assert.equal(label.status, 201);
  for (const [user, id] of cases) {
    for (const path of ["", "/messages", "/notes"]) {
      assert.equal((await send(user, "GET", `conversations/${id}${path}`)).status, 404, path);
    }
    const media = { path: `${a.id}/${id}/x.png`, mimeType: "image/png" };
    for (const [method, path, body] of [
      ["POST", "messages", { content: "x" }],
      ["POST", "uploads", { mimeType: "image/png", size: 5 }],
      ["POST", "media", media],
      ["POST", "voice", { ...media, mimeType: "audio/ogg" }],
      ["POST", "template", { name: "t", language: "ar", variables: [], renderedText: "x" }],
      ["PUT", "pin", { pinned: true }],
      ["PUT", "labels", { labelIds: [label.body.id] }],
      ["PUT", "assignee", { assigneeId: null }],
      ["POST", "alerts", { recipientId: admin }],
      ["POST", "notes", { content: "x" }],
      [
        "POST",
        "reminders",
        { dueAt: new Date(Date.now() + 60_000).toISOString(), visibility: "PRIVATE" },
      ],
    ] as const) {
      const res = await send(user, method, `conversations/${id}/${path}`, body);
      assert.equal(res.status, 422, `${method} ${path}`);
    }
  }
  assert.equal(outside.sent.length, 0);
  const seen = await send(branchAgent, "GET", "conversations");
  const ids = (seen.body as unknown as { id: string }[]).map((c) => c.id);
  assert.ok(!ids.includes(branchB.id));
});

test("message-level actions stop at the clinic and the branch too", async () => {
  const theirs = await makeChat(b, null);
  const branchB = await makeChat(a, numberB);
  const escalate = async (chat: { id: string }, clinicId: string) => {
    const session = await prisma.chatSession.create({
      data: { conversationId: chat.id, clinicId, expiresAt: new Date(Date.now() + 60_000) },
    });
    const escalation = await prisma.escalation.create({
      data: { conversationId: chat.id, clinicId, sessionId: session.id },
    });
    return { session: session.id, escalation: escalation.id };
  };
  for (const [user, chat, clinicId] of [
    [admin, theirs, b.id],
    [branchAgent, branchB, a.id],
  ] as const) {
    const { session, escalation } = await escalate(chat, clinicId);
    const note = { content: "x", visibility: "CLINIC" };
    const id = chat.message.id;
    assert.equal((await send(user, "POST", `messages/${id}/notes`, note)).status, 422);
    assert.equal((await send(user, "POST", `messages/${id}/retry`)).status, 422);
    assert.equal((await send(user, "GET", `messages/${id}/media`)).status, 404);
    assert.equal((await send(user, "POST", `escalations/${escalation}/resolve`)).status, 422);
    const ai = { enabled: false };
    assert.equal((await send(user, "PUT", `sessions/${session}/ai`, ai)).status, 422);
  }
  // Their own clinic's does work, and resuming the AI settles the escalation.
  const mine = await escalate(branchB, a.id);
  assert.equal(
    (await send(agent, "PUT", `sessions/${mine.session}/ai`, { enabled: true })).status,
    200
  );
  const settled = await prisma.escalation.findUniqueOrThrow({ where: { id: mine.escalation } });
  assert.equal(settled.resolvedById, agent);
});

// ─── Tools ───────────────────────────────────────────────────────────────────

test("labels, reminders and notes belong to who made them", async () => {
  const chat = await makeChat();
  const at = `conversations/${chat.id}`;
  const label = await send(agent, "POST", "labels", { name: "VIP", color: "red" });
  const { id } = label.body as { id: string };
  assert.equal((await send(agent, "POST", "labels", { name: "VIP", color: "red" })).status, 422);
  assert.equal((await send(agent, "POST", "labels", { name: "X", color: "#fff" })).status, 400);
  assert.equal(
    (await send(admin, "PUT", `labels/${id}`, { name: "Mine", color: "red" })).status,
    422
  );
  // Someone else's label is ignored.
  assert.equal((await send(admin, "PUT", `${at}/labels`, { labelIds: [id] })).status, 200);
  assert.equal(await prisma.conversationLabel.count({ where: { conversationId: chat.id } }), 0);
  assert.equal((await send(agent, "PUT", `${at}/labels`, { labelIds: [id] })).status, 200);
  assert.deepEqual((await send(agent, "GET", at)).body.labelIds, [id]);

  const dueAt = new Date(Date.now() + 3600_000).toISOString();
  const past = new Date(Date.now() - 3600_000).toISOString();
  const remind = (body: object) =>
    send(agent, "POST", `${at}/reminders`, { dueAt, visibility: "PRIVATE", ...body });
  assert.equal((await remind({ dueAt: past })).status, 422);
  assert.equal((await remind({ dueAt: "soon" })).status, 400);
  assert.equal((await remind({ note: "call" })).status, 201);
  const mine = (await send(agent, "GET", "reminders")).body as unknown as {
    id: string;
    dueAt: string;
  }[];
  assert.deepEqual(
    mine.map((r) => r.dueAt),
    [dueAt]
  );
  assert.equal((await send(admin, "POST", `reminders/${mine[0].id}/complete`)).status, 422);
  assert.equal((await send(admin, "DELETE", `reminders/${mine[0].id}`)).status, 422);
  assert.equal((await send(agent, "POST", `reminders/${mine[0].id}/complete`)).status, 201);

  const note = await send(agent, "POST", `${at}/notes`, { content: " internal " });
  assert.equal(note.body.content, "internal");
  assert.equal((await send(admin, "DELETE", `notes/${note.body.id}`)).status, 422);
  assert.equal((await send(agent, "DELETE", `notes/${note.body.id}`)).status, 200);
});

test("a conversation goes only to a colleague who works the inbox", async () => {
  const chat = await makeChat();
  const at = `conversations/${chat.id}`;
  const outsider = (await makeMember(a.id, { role: "STAFF", permissions: ["patients"] })).id;
  assert.equal((await send(agent, "PUT", `${at}/assignee`, { assigneeId: outsider })).status, 422);
  assert.equal((await send(agent, "POST", `${at}/alerts`, { recipientId: agent })).status, 422);
  assert.equal((await send(agent, "PUT", `${at}/assignee`, { assigneeId: admin })).status, 200);
  const raised = await send(agent, "POST", `${at}/alerts`, { recipientId: admin, note: "help" });
  assert.equal(raised.status, 201);
  assert.equal((await send(admin, "GET", "needs-me")).body.count, 1);
  // Answering the patient answers the colleague; the assignment stays open until seen.
  assert.equal((await send(admin, "POST", `${at}/messages`, { content: "hi" })).status, 201);
  const open = await prisma.staffAlert.findMany({
    where: { conversationId: chat.id, resolvedAt: null },
  });
  assert.deepEqual(
    open.map((x) => x.kind),
    ["ASSIGNMENT"]
  );
  assert.equal((await send(agent, "POST", `alerts/${open[0].id}/resolve`)).status, 201);
});

// ─── Replies ─────────────────────────────────────────────────────────────────

test("a reply is saved, sent from the patient's number and quotes only this conversation", async () => {
  const chat = await makeChat(a, numberB);
  const other = await makeChat();
  const path = `conversations/${chat.id}/messages`;
  const first = await send(agent, "POST", path, {
    content: "hi",
    replyToId: chat.message.id,
  });
  assert.equal(first.status, 201);
  assert.equal(first.body.whatsappSendFailed, false);
  assert.equal(outside.sent[0].text, "hi");
  assert.equal(outside.sent[0].quotes, chat.message.whatsappMessageId);
  const saved = await reply(first.body.messageId as string);
  assert.deepEqual(
    [saved.senderId, saved.whatsappConfigId, saved.replyToId],
    [agent, numberB, chat.message.id]
  );
  assert.ok(saved.whatsappMessageId);

  const second = await send(agent, "POST", path, {
    content: "hi",
    replyToId: other.message.id,
    whatsappConfigId: numberA,
  });
  const unquoted = await reply(second.body.messageId as string);
  assert.deepEqual([unquoted.replyToId, unquoted.whatsappConfigId], [null, numberA]);
  assert.equal((await send(agent, "POST", path, { content: "  " })).status, 400);
});

test("branch staff read and answer the clinic's own number, not what went to another branch", async () => {
  const main = await makeNumber(a, null);
  const chat = await makeChat(a, main);
  const path = `conversations/${chat.id}`;
  const list = async (query = "") =>
    (
      (await send(branchAgent, "GET", `conversations${query}`)).body as unknown as { id: string }[]
    ).map((c) => c.id);
  assert.ok((await list()).includes(chat.id));
  // It is no branch's chat, so the branch filter leaves it out.
  assert.ok(!(await list(`?branch=${a.branchA.id}`)).includes(chat.id));

  const sent = await send(branchAgent, "POST", `${path}/messages`, { content: "hi" });
  assert.equal(sent.status, 201, String(sent.body.error));
  assert.equal((await reply(sent.body.messageId as string)).whatsappConfigId, main);

  const tagged = await prisma.message.create({
    data: {
      conversationId: chat.id,
      clinicId: a.id,
      senderType: "USER",
      content: "for branch B",
      whatsappConfigId: main,
      branchId: a.branchB.id,
    },
  });
  const { body } = await send(branchAgent, "GET", `${path}/messages`);
  const seen = (body.messages as { id: string }[]).map((m) => m.id);
  assert.ok(seen.includes(chat.message.id));
  assert.ok(!seen.includes(tagged.id));

  const noBranch = (
    await makeMember(a.id, { role: "STAFF", permissions: ["messages"], branchIds: [] })
  ).id;
  assert.equal((await send(noBranch, "GET", path)).status, 404);
});

test("an escalation alerts the staff who can open the chat", async () => {
  const clinic = await makeClinic();
  const member = async (branchIds: string[] | undefined, subscribed = true) => {
    const { id: userId } = await makeMember(clinic.id, {
      role: "STAFF",
      permissions: ["messages"],
      branchIds,
    });
    const row = await prisma.clinicMember.findUniqueOrThrow({
      where: { userId_clinicId: { userId, clinicId: clinic.id } },
    });
    await prisma.memberWhatsappLink.create({
      data: { memberId: row.id, clinicId: clinic.id, phone: newPhone(), verifiedAt: new Date() },
    });
    if (subscribed)
      await prisma.staffEventRecipient.create({
        data: { memberId: row.id, clinicId: clinic.id, event: "AI_ESCALATION" },
      });
    return row.id;
  };
  const everywhere = await member(undefined);
  const inA = await member([clinic.branchA.id]);
  const inB = await member([clinic.branchB.id]);
  await member([]);
  await member([clinic.branchA.id], false);

  const alerted = async (numberId: string | null, branchId: string | null = null) => {
    const chat = await makeChat(clinic, numberId);
    if (branchId)
      await prisma.message.update({ where: { id: chat.message.id }, data: { branchId } });
    await notifyAiEscalation({
      clinicId: clinic.id,
      conversationId: chat.id,
      escalationId: randomUUID(),
      reason: null,
    });
    const rows = await prisma.staffNotification.findMany({ where: { conversationId: chat.id } });
    return rows.map((r) => r.memberId).sort();
  };
  const main = await makeNumber(clinic, null);
  assert.deepEqual(await alerted(main), [everywhere, inA, inB].sort());
  assert.deepEqual(await alerted(main, clinic.branchB.id), [everywhere, inB].sort());
  assert.deepEqual(
    await alerted(await makeNumber(clinic, clinic.branchA.id)),
    [everywhere, inA].sort()
  );
  // A website chat: branch staff can't open it.
  assert.deepEqual(await alerted(null), [everywhere]);
});

test("a branch member can't send from another branch's number", async () => {
  const chat = await makeChat();
  const sent = await send(branchAgent, "POST", `conversations/${chat.id}/messages`, {
    content: "hi",
    whatsappConfigId: numberB,
  });
  assert.equal((await reply(sent.body.messageId as string)).whatsappConfigId, numberA);
});

test("a refused send stays in the thread, and a retry sends it once", async () => {
  const chat = await makeChat();
  outside.sendWorks = () => false;
  const sent = await send(agent, "POST", `conversations/${chat.id}/messages`, { content: "hi" });
  assert.equal(sent.status, 201);
  assert.equal(sent.body.whatsappSendFailed, true);
  const retry = () => send(agent, "POST", `messages/${sent.body.messageId}/retry`);
  assert.equal((await retry()).status, 422);
  outside.sendWorks = () => true;
  assert.equal((await retry()).status, 201);
  assert.equal((await retry()).status, 201);
  assert.equal(outside.sent.length, 1);
  assert.equal(await prisma.message.count({ where: { conversationId: chat.id } }), 2);
  // What the patient wrote is never sent back to them.
  assert.equal((await send(agent, "POST", `messages/${chat.message.id}/retry`)).status, 422);
});

test("the official number is closed 24 hours after the patient's last message", async () => {
  const c = await makeClinic();
  const number = await makeNumber(c, null, "META_CLOUD");
  const chat = await makeChat(c, number);
  const boss = (await makeMember(c.id, { role: "ADMIN" })).id;
  const text = (content: string) =>
    api.call(`inbox/conversations/${chat.id}/messages`, {
      user: boss,
      clinic: c,
      method: "POST",
      body: JSON.stringify({ content }),
    });
  // Its credentials are missing, so it is saved but not sent.
  assert.equal((await text("in time")).body.whatsappSendFailed, true);
  await prisma.message.update({
    where: { id: chat.message.id },
    data: { createdAt: new Date(Date.now() - 25 * 3600_000) },
  });
  const late = await text("too late");
  assert.equal(late.status, 422);
  assert.match(late.body.error as string, /24/);
  assert.equal(await prisma.message.count({ where: { conversationId: chat.id } }), 2);
});

test("an uploaded file is sent, and staff open it through a link", async () => {
  const chat = await makeChat();
  const path = await upload(chat.id, "picture", "image/png");
  const at = `conversations/${chat.id}/media`;
  const sent = await send(agent, "POST", at, { path, mimeType: "image/png", caption: "see" });
  assert.equal(sent.status, 201);
  assert.deepEqual([outside.sent[0].file, outside.sent[0].text], ["picture", "see"]);

  const open = async (user: string) => {
    const res = await api.open(`inbox/messages/${sent.body.messageId}/media`, { user, clinic: a });
    res.resume();
    return res;
  };
  const link = await open(agent);
  assert.equal(link.statusCode, 302);
  assert.equal(await (await fetch(link.headers.location!)).text(), "picture");
  assert.equal((await open((await makeMember(a.id, { role: "PATIENT" })).id)).statusCode, 403);
});

test("a file must be uploaded, and to this conversation", async () => {
  const chat = await makeChat();
  const theirs = await makeChat(a, numberB);
  const path = await upload(theirs.id, "private", "image/png");
  for (const wrong of [
    path,
    `${a.id}/${chat.id}/never-uploaded.png`,
    `${a.id}/${chat.id}/../${theirs.id}/${path.split("/").at(-1)}`,
  ]) {
    const body = { path: wrong, mimeType: "image/png" };
    const res = await send(agent, "POST", `conversations/${chat.id}/media`, body);
    assert.equal(res.status, 422, wrong);
  }
  assert.equal(outside.sent.length, 0);
  const huge = { mimeType: "video/mp4", size: 101 * 1024 * 1024 };
  assert.equal((await send(agent, "POST", `conversations/${chat.id}/uploads`, huge)).status, 422);
});

test("a voice note is sent at once and waits for its transcript", async () => {
  const chat = await makeChat();
  const path = await upload(chat.id, "sound", "audio/ogg");
  const body = { path, mimeType: "audio/ogg", durationSec: 3.4 };
  const sent = await send(agent, "POST", `conversations/${chat.id}/voice`, body);
  assert.equal(sent.status, 201);
  assert.equal(outside.sent[0].file, "sound");
  const saved = await reply(sent.body.messageId as string);
  assert.equal(saved.content, STAFF_VOICE_PLACEHOLDER);
  const { voice } = saved.metadata as { voice: { status: string; durationSec: number } };
  assert.deepEqual([voice.status, voice.durationSec], ["transcribing", 3]);
});

test("a quick reply sends its text or its own copy of the image, and counts", async () => {
  const chat = await makeChat();
  const mediaPath = `${a.id}/quick-replies/${randomUUID()}.png`;
  s3.objects.set(`patient-media/${mediaPath}`, {
    bytes: Buffer.from("map"),
    contentType: "image/png",
  });
  const make = (data: object, clinicId = a.id) =>
    prisma.quickReply.create({ data: { clinicId, title: "T", content: "address", ...data } });
  const [plain, image, theirs] = await Promise.all([
    make({}),
    make({ mediaPath, mediaMimeType: "image/png" }),
    make({}, b.id),
  ]);
  const use = (quickReplyId: string) =>
    send(agent, "POST", `conversations/${chat.id}/quick-reply`, { quickReplyId });
  assert.equal((await use(theirs.id)).status, 422);
  assert.equal((await use(plain.id)).status, 201);
  const sent = await use(image.id);
  assert.equal(sent.status, 201);
  assert.deepEqual(
    outside.sent.map((m) => [m.text, m.file]),
    [
      ["address", undefined],
      ["address", "map"],
    ]
  );
  const { media } = (await reply(sent.body.messageId as string)).metadata as {
    media: { storagePath: string };
  };
  assert.ok(media.storagePath.startsWith(`${a.id}/${chat.id}/`));
  const used = await prisma.quickReply.findUniqueOrThrow({ where: { id: image.id } });
  assert.equal(used.usageCount, 1);
});

test("a website visitor's conversation needs no WhatsApp", async () => {
  const visitor = await makeProfile({ clinicId: a.id });
  const { id } = await prisma.conversation.create({
    data: {
      clinicId: a.id,
      channel: "WEB",
      userId: visitor.id,
      messages: { create: { clinicId: a.id, senderType: "USER", content: "hi" } },
    },
  });
  const sent = await send(agent, "POST", `conversations/${id}/messages`, { content: "welcome" });
  assert.deepEqual([sent.status, sent.body.whatsappSendFailed], [201, false]);
  assert.equal(outside.sent.length, 0);
  const template = { name: "t", language: "ar", variables: [], renderedText: "x" };
  assert.equal((await send(agent, "POST", `conversations/${id}/template`, template)).status, 422);
});
