import assert from "node:assert/strict";
import type { IncomingMessage } from "node:http";
import { after, afterEach, before, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { prisma } from "@clinica/core/lib/prisma";
import type { RealtimeEvent } from "@clinica/core/lib/realtime-events";
import { makeClinic, makeMember, type TestClinic } from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";
import { RealtimeService } from "../../core/realtime/realtime.service";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let numberA: string;
let admin: string;
const open: Stream[] = [];

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  const number = await prisma.whatsappConfig.create({
    data: { clinicId: a.id, branchId: a.branchA.id, webhookToken: crypto.randomUUID() },
  });
  numberA = number.id;
  admin = (await makeMember(a.id, { role: "ADMIN" })).id;
});
afterEach(() => open.splice(0).forEach((s) => s.res.destroy()));
after(() => api.close());

interface Received {
  name: string;
  data: RealtimeEvent | null;
}

/** An open /api/realtime connection and everything it has received. */
class Stream {
  readonly received: Received[] = [];
  ended = false;
  constructor(readonly res: IncomingMessage) {
    let buffer = "";
    res.setEncoding("utf8");
    res.on("data", (chunk: string) => {
      buffer += chunk;
      const blocks = buffer.split("\n\n");
      buffer = blocks.pop()!;
      for (const block of blocks) {
        const field = (key: string) =>
          block
            .split("\n")
            .find((l) => l.startsWith(`${key}: `))
            ?.slice(key.length + 2);
        this.received.push({ name: field("event") ?? "message", data: JSON.parse(field("data")!) });
      }
    });
    res.on("close", () => (this.ended = true));
    res.on("error", () => {});
  }
  get events() {
    return this.received.flatMap((r) => (r.data ? [r.data] : []));
  }
  has(id: string) {
    return this.events.some((e) => ("row" in e ? e.row.id : e.id) === id);
  }
  count(name: string) {
    return this.received.filter((r) => r.name === name).length;
  }
}

async function until(what: string, done: () => boolean, ms = 5000) {
  for (const end = Date.now() + ms; !done(); await sleep(10)) {
    if (Date.now() > end) assert.fail(`timed out waiting for ${what}`);
  }
}

async function connect(user: string, clinic: TestClinic) {
  const stream = new Stream(await api.open("realtime", { user, clinic }));
  open.push(stream);
  assert.equal(stream.res.statusCode, 200);
  await until("ready", () => stream.count("ready") === 1);
  return stream;
}

const makeConversation = (data: { userId?: string; kind?: "STAFF_ASSISTANT" } = {}) =>
  prisma.conversation.create({ data: { clinicId: a.id, channel: "WHATSAPP", ...data } });

const makeMessage = (conversationId: string, whatsappConfigId: string | null = numberA) =>
  prisma.message.create({
    data: {
      conversationId,
      clinicId: a.id,
      senderType: "USER",
      content: "hi",
      whatsappConfigId,
      metadata: { toolCalls: [] },
    },
  });

const staff = async (permissions: string[], branchIds?: string[]) =>
  (await makeMember(a.id, { role: "STAFF", permissions, branchIds })).id;

/** Everyone is told in one go, so once `witness` has it the others would too. */
async function settled(witness: Stream, id: string) {
  await until("the event", () => witness.has(id));
  await sleep(50);
}

test("needs a session and a membership in the host's clinic", async () => {
  assert.equal((await api.call("realtime", { clinic: a })).status, 401);
  assert.equal((await api.call("realtime", { user: admin, clinic: b })).status, 403);
  assert.equal((await api.call("realtime", { user: admin })).status, 404);
});

test("a message reaches the inbox staff who may see it, and nobody else", async () => {
  const patient = (await makeMember(a.id, { role: "PATIENT" })).id;
  const [own, branchA, branchB, noBranch, noPermission, doctor, otherClinic, otherPatient, mine] =
    await Promise.all([
      connect(admin, a),
      connect(await staff(["messages"], [a.branchA.id]), a),
      connect(await staff(["messages"], [a.branchB.id]), a),
      connect(await staff(["messages"], []), a),
      connect(await staff(["appointments"]), a),
      connect((await makeMember(a.id, { role: "DOCTOR" })).id, a),
      connect((await makeMember(b.id, { role: "ADMIN" })).id, b),
      connect((await makeMember(a.id, { role: "PATIENT" })).id, a),
      connect(patient, a),
    ]);
  const conversation = await makeConversation({ userId: patient });
  const message = await makeMessage(conversation.id);
  await settled(own, message.id);

  assert.equal(branchA.has(message.id), true);
  for (const [who, stream] of Object.entries({
    branchB,
    noBranch,
    noPermission,
    doctor,
    otherClinic,
    otherPatient,
  })) {
    assert.deepEqual(stream.events, [], who);
  }

  const full = own.events[0];
  assert.ok(full.table === "messages" && full.op === "insert");
  assert.deepEqual(full.row.metadata, { toolCalls: [] });
  assert.equal(full.row.createdAt, message.createdAt.toISOString());

  // The patient gets their own message, without what's internal to the clinic.
  const signal = mine.events[0];
  assert.ok(signal.table === "messages");
  assert.equal(signal.row.id, message.id);
  assert.equal(signal.row.metadata, null);
  assert.equal(signal.row.whatsappConfigId, null);
});

test("branch staff don't get website messages, even in a conversation they can open", async () => {
  const conversation = await makeConversation();
  await makeMessage(conversation.id);
  const [own, branchA] = await Promise.all([
    connect(admin, a),
    connect(await staff(["messages"], [a.branchA.id]), a),
  ]);
  const message = await makeMessage(conversation.id, null);
  await settled(own, message.id);
  assert.deepEqual(branchA.events, []);
});

test("the clinic's own number reaches every branch's staff, until the chat is a branch's", async () => {
  const main = await prisma.whatsappConfig.create({
    data: { clinicId: a.id, provider: "EVOLUTION", webhookToken: crypto.randomUUID() },
  });
  const [own, branchA, branchB, noBranch] = await Promise.all([
    connect(admin, a),
    connect(await staff(["messages"], [a.branchA.id]), a),
    connect(await staff(["messages"], [a.branchB.id]), a),
    connect(await staff(["messages"], []), a),
  ]);
  const conversation = await makeConversation();
  const general = await makeMessage(conversation.id, main.id);
  await settled(own, general.id);
  assert.deepEqual([branchA.has(general.id), branchB.has(general.id)], [true, true]);

  const routed = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      clinicId: a.id,
      senderType: "USER",
      content: "hi",
      whatsappConfigId: main.id,
      branchId: a.branchB.id,
    },
  });
  await settled(own, routed.id);
  assert.deepEqual([branchA.has(routed.id), branchB.has(routed.id)], [false, true]);
  assert.deepEqual(noBranch.events, []);
});

test("edits are announced; read receipts and rolled-back writes are not", async () => {
  const conversation = await makeConversation();
  const message = await makeMessage(conversation.id);
  const own = await connect(admin, a);

  await prisma.message.update({ where: { id: message.id }, data: { isRead: true } });
  await prisma
    .$transaction(async (tx) => {
      await tx.message.update({ where: { id: message.id }, data: { content: "never" } });
      throw new Error("roll back");
    })
    .catch(() => {});
  await prisma.message.update({
    where: { id: message.id },
    data: { metadata: { reaction: { emoji: "👍" } } },
  });
  await settled(own, message.id);

  assert.equal(own.events.length, 1);
  const [event] = own.events;
  assert.ok(event.table === "messages" && event.op === "update");
  assert.equal(event.row.content, "hi");
});

test("escalations go to the inbox, once raised and once resolved", async () => {
  const conversation = await makeConversation();
  await makeMessage(conversation.id);
  const session = await prisma.chatSession.create({
    data: { conversationId: conversation.id, clinicId: a.id, expiresAt: new Date() },
  });
  const [own, branchA, branchB] = await Promise.all([
    connect(admin, a),
    connect(await staff(["messages"], [a.branchA.id]), a),
    connect(await staff(["messages"], [a.branchB.id]), a),
  ]);
  const { id } = await prisma.escalation.create({
    data: { conversationId: conversation.id, sessionId: session.id, clinicId: a.id },
  });
  await settled(own, id);
  await prisma.escalation.update({ where: { id }, data: { resolvedAt: new Date() } });
  await until("both events", () => own.events.length === 2 && branchA.events.length === 2);
  assert.deepEqual(
    own.events.map((e) => e.op),
    ["insert", "update"]
  );
  assert.deepEqual(branchB.events, []);
});

test("alerts reach only their recipient, private notes only their author", async () => {
  const conversation = await makeConversation();
  const message = await makeMessage(conversation.id);
  const colleague = await staff(["messages"]);
  const [own, theirs] = await Promise.all([connect(admin, a), connect(colleague, a)]);
  const base = { clinicId: a.id, conversationId: conversation.id };

  const alert = await prisma.staffAlert.create({
    data: { ...base, recipientId: colleague, actorId: admin, kind: "ESCALATION" },
  });
  const note = { ...base, messageId: message.id, authorId: admin, content: "n" };
  const secret = await prisma.messageNote.create({ data: { ...note, visibility: "PRIVATE" } });
  const shared = await prisma.messageNote.create({ data: { ...note, visibility: "CLINIC" } });
  const thread = await prisma.internalNote.create({
    data: { ...base, authorId: admin, content: "n" },
  });
  await until("the last note", () => own.has(thread.id) && theirs.has(thread.id));

  const seen = (s: Stream) => [alert, secret, shared, thread].map(({ id }) => s.has(id));
  assert.deepEqual(seen(own), [false, true, true, true]);
  assert.deepEqual(seen(theirs), [true, false, true, true]);

  await prisma.internalNote.delete({ where: { id: thread.id } });
  await until("the delete", () =>
    theirs.events.some((e) => e.op === "delete" && e.id === thread.id)
  );
});

test("a member's thread with the team assistant stays theirs", async () => {
  const doctor = (await makeMember(a.id, { role: "DOCTOR" })).id;
  const [own, theirs] = await Promise.all([connect(admin, a), connect(doctor, a)]);
  const conversation = await makeConversation({ userId: doctor, kind: "STAFF_ASSISTANT" });
  const message = await makeMessage(conversation.id, null);
  await settled(theirs, message.id);
  assert.deepEqual(own.events, []);
});

test("a history import becomes one refetch, not thousands of events", async () => {
  const own = await connect(admin, a);
  const conversation = await makeConversation();
  await prisma.message.createMany({
    data: Array.from({ length: 1500 }, (_, i) => ({
      conversationId: conversation.id,
      clinicId: a.id,
      senderType: "USER" as const,
      content: `old ${i}`,
    })),
  });
  await until("resync", () => own.count("resync") > 0);
  await sleep(200);
  // How NOTIFYs are split over batches is timing; that it stays small is not.
  assert.ok(own.received.length < 210, `${own.received.length} events`);
});

test("losing the database connection ends in a refetch, and events flow again", async () => {
  const own = await connect(admin, a);
  await prisma.$queryRaw`
    SELECT pg_terminate_backend(pid)::text FROM pg_stat_activity
    WHERE application_name = 'clinica-api-realtime' AND datname = current_database()`;
  await until("resync", () => own.count("resync") === 1);
  const message = await makeMessage((await makeConversation()).id);
  await until("the event", () => own.has(message.id));
});

test("a removed member is disconnected; a changed role applies without reconnecting", async () => {
  const leaver = await staff(["messages"]);
  const demoted = await staff(["messages"]);
  const [own, gone, limited] = await Promise.all([
    connect(admin, a),
    connect(leaver, a),
    connect(demoted, a),
  ]);
  await prisma.clinicMember.deleteMany({ where: { userId: leaver } });
  await prisma.clinicRole.updateMany({
    where: { members: { some: { userId: demoted } } },
    data: { permissions: [] },
  });
  await api.app.get(RealtimeService)["recheckAccess"]();

  await until("the disconnect", () => gone.ended);
  const message = await makeMessage((await makeConversation()).id);
  await settled(own, message.id);
  assert.equal(limited.ended, false);
  assert.deepEqual(limited.events, []);
});
