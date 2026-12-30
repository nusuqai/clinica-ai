import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import type { Job } from "bullmq";
import { prisma } from "@clinica/core/lib/prisma";
import {
  startHistorySync,
  stopHistorySync,
} from "@clinica/core/server/services/evolutionHistorySync";
import {
  pendingStaffVoices,
  transcribeStaffVoice,
} from "@clinica/core/server/services/staffReplies";
import {
  makeBookableSlot,
  makeClinic,
  makeMember,
  makeProfile,
  type TestClinic,
} from "@clinica/core/testing/db";
import { startFakeS3 } from "@clinica/core/testing/s3";
import { startTestApi, type TestApi } from "../../testing/api";
import { outside } from "../../testing/outside-world";
import {
  evolutionEvent,
  evolutionMessage,
  makeNumber,
  newPhone,
  type TestNumber,
} from "../../testing/whatsapp";
import { ProcessorsService } from "./processors.service";
import { QueuesService, type TranscriptJob } from "../../core/queue/queues.service";
import { WorkersService } from "./workers.service";

let api: TestApi;
let clinic: TestClinic;
let number: TestNumber;
let s3: Awaited<ReturnType<typeof startFakeS3>>;
const defaults = { ...outside };

before(async () => {
  s3 = await startFakeS3();
  Object.assign(process.env, s3.env());
  api = await startTestApi({ jobs: true });
  clinic = await makeClinic();
  number = await makeNumber(clinic);
});
beforeEach(() => {
  Object.assign(outside, defaults, { sent: [], prompts: [] });
});
after(async () => {
  await api.close().catch(() => {});
  await s3.close();
});

const queues = () => api.app.get(QueuesService);
const processors = () => api.app.get(ProcessorsService);

async function deliver(to: TestNumber, data: unknown, event?: string) {
  const path = `evolution/webhook/${to.token}`;
  const res = await api.call(path, { method: "POST", body: evolutionEvent(to, data, event) });
  assert.equal(res.status, 200);
}

async function until<T>(what: string, check: () => T | Promise<T>, ms = 15_000): Promise<T> {
  for (const end = Date.now() + ms; ; await sleep(25)) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail(`timed out waiting for ${what}`);
  }
}

const sentTo = (phone: string) => outside.sent.filter((m) => m.number.includes(phone));
const messagesOf = (phone: string, clinicId = clinic.id) =>
  prisma.message.findMany({
    where: { clinicId, conversation: { whatsappPhone: { contains: phone } } },
    orderBy: { createdAt: "asc" },
  });
const processingOf = (phone: string) =>
  prisma.conversationProcessing.findFirst({
    where: { conversation: { clinicId: clinic.id, whatsappPhone: { contains: phone } } },
  });

// ─── Messages and replies ─────────────────────────────────────────────────────

test("a burst of messages is stored in order and gets one reply", async () => {
  const phone = newPhone();
  outside.answer = async (prompt) =>
    ["one", "two", "three"].every((t) => prompt.includes(t)) ? "all three" : "partial";
  for (const text of ["one", "two", "three"]) await deliver(number, evolutionMessage(phone, text));

  await until("the reply", () => sentTo(phone).length > 0);
  await sleep(1500); // time enough for a second one
  assert.deepEqual(
    sentTo(phone).map((m) => m.text),
    ["all three"]
  );
  assert.deepEqual(
    (await messagesOf(phone)).map((m) => m.content),
    ["one", "two", "three", "all three"]
  );
  assert.equal((await processingOf(phone))?.status, "IDLE");
});

test("a campaign goes out, its ticks come back, and «إيقاف» ends it for that person", async () => {
  const own = await makeClinic();
  const from = await makeNumber(own);
  const admin = (await makeMember(own.id, { role: "ADMIN" })).id;
  const phone = newPhone();
  outside.evolution = async (path, body) => {
    if (path.startsWith("/instance/connectionState/")) return { instance: { state: "open" } };
    if (path.startsWith("/chat/whatsappNumbers/")) {
      return (body.numbers as string[]).map((n) => ({
        exists: true,
        jid: `${n}@s.whatsapp.net`,
        number: n,
      }));
    }
    return {};
  };
  const created = await api.call("campaigns", {
    user: admin,
    clinic: own,
    method: "POST",
    body: JSON.stringify({
      name: "Offer",
      provider: "EVOLUTION",
      lists: [{ whatsappConfigId: from.id, conversationIds: [], pastedText: phone }],
      texts: ["a new offer"],
      media: null,
      template: null,
      gapMinSec: 5,
      gapMaxSec: 5,
      dailyCap: 10,
      hoursEnabled: false,
      hoursStart: "10:00",
      hoursEnd: "20:00",
      cooldownDays: 0,
      attributionDays: 7,
      appendOptOutLine: false,
      includeOptedOut: false,
      scheduledAt: null,
    }),
  });
  assert.equal(created.status, 201, String(created.body.error));
  const campaignId = created.body.campaignId as string;
  const recipient = () => prisma.campaignRecipient.findFirstOrThrow({ where: { campaignId } });

  await until("the message", async () => (await recipient()).status === "SENT", 30_000);
  assert.deepEqual(
    sentTo(phone).map((m) => m.text),
    ["a new offer"]
  );
  // Sending two at once must not send it twice.
  await Promise.all([processors().campaigns(), processors().campaigns()]);
  assert.equal(sentTo(phone).length, 1);
  const credit = () => prisma.clinicAiCredit.findUniqueOrThrow({ where: { clinicId: own.id } });
  await until("the charge", async () => (await credit()).unitBalance.toNumber() === 99);

  const { messageId } = await recipient();
  const sent = await prisma.message.findUniqueOrThrow({ where: { id: messageId! } });
  const tick = (status: string) =>
    deliver(from, { keyId: sent.whatsappMessageId, fromMe: true, status }, "messages.update");
  await Promise.all([tick("READ"), tick("DELIVERY_ACK")]);
  await until("the read tick", async () => (await recipient()).readAt !== null);
  await sleep(300);
  const after = await prisma.message.findUniqueOrThrow({ where: { id: sent.id } });
  assert.equal(after.deliveryStatus, "READ");

  await deliver(from, evolutionMessage(phone, "إيقاف"));
  await until("the opt-out", () => prisma.marketingOptOut.count({ where: { clinicId: own.id } }));
});

test("a number that loses its phone stops its campaigns", async () => {
  const own = await makeClinic();
  const from = await makeNumber(own);
  const { id: campaignId } = await prisma.campaign.create({
    data: {
      clinicId: own.id,
      name: "Later",
      provider: "EVOLUTION",
      status: "RUNNING",
      texts: ["x"],
      numbers: {
        create: {
          whatsappConfigId: from.id,
          status: "SENDING",
          nextSendAt: new Date(Date.now() + 60 * 60_000),
        },
      },
    } as never,
  });
  await deliver(from, { state: "close" }, "connection.update");
  const paused = () => prisma.campaignNumber.findFirstOrThrow({ where: { campaignId } });
  await until("the pause", async () => (await paused()).status === "PAUSED");
  assert.equal((await paused()).pausedReason, "DISCONNECTED");
});

test("a message that arrives while the reply is being written gets its own", async () => {
  const phone = newPhone();
  outside.answer = async (prompt) => {
    if (prompt.includes("second")) return "to the second";
    await sleep(2500);
    return "to the first";
  };
  await deliver(number, evolutionMessage(phone, "first"));
  await until("the model call", () => outside.prompts.length === 1);
  await deliver(number, evolutionMessage(phone, "second"));
  await until("both replies", () => sentTo(phone).length === 2);
  assert.deepEqual(
    sentTo(phone).map((m) => m.text),
    ["to the first", "to the second"]
  );
});

test("the same message delivered twice is stored and answered once", async () => {
  const phone = newPhone();
  const message = evolutionMessage(phone, "hello");
  await Promise.all([deliver(number, message), deliver(number, message)]);
  await until("the reply", () => sentTo(phone).length > 0);
  await deliver(number, message);
  await sleep(2000);
  assert.equal(sentTo(phone).length, 1);
  assert.equal((await messagesOf(phone)).filter((m) => m.senderType === "USER").length, 1);
});

test("a reply WhatsApp didn't take is sent again, not written again", async () => {
  const phone = newPhone();
  let broken = true;
  outside.sendWorks = () => !broken;
  await deliver(number, evolutionMessage(phone, "hello"));
  await until("the failed send", async () => (await processingOf(phone))?.retryCount === 1);
  const asked = outside.prompts.length;
  broken = false;
  await until("the reply", () => sentTo(phone).length === 1);
  assert.equal(outside.prompts.length, asked);
});

test("a reply whose alarm was lost with Redis is found by the sweep", async () => {
  const phone = newPhone();
  await prisma.clinic.update({ where: { id: clinic.id }, data: { debounceSeconds: 3 } });
  await deliver(number, evolutionMessage(phone, "hello"));
  await until("the alarm", async () => (await queues().get("replies").getDelayedCount()) > 0);
  await queues().get("replies").obliterate({ force: true });
  await prisma.clinic.update({ where: { id: clinic.id }, data: { debounceSeconds: 1 } });

  await sleep(3200);
  await processors().overdueReplies();
  await until("the reply", () => sentTo(phone).length === 1);
});

test("a message saved by an attempt that then failed is still answered", async () => {
  const phone = newPhone();
  // Fails the first time the reply is asked for, after the message was stored.
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION test_fail_once() RETURNS trigger AS $$
    BEGIN
      IF EXISTS (SELECT 1 FROM conversations WHERE id = NEW."conversationId" AND "whatsappPhone" LIKE '%${phone}%')
        AND nextval('test_fail_once_seq') = 1
      THEN RAISE EXCEPTION 'test failure'; END IF;
      RETURN NEW;
    END $$ LANGUAGE plpgsql`);
  await prisma.$executeRawUnsafe(`CREATE SEQUENCE test_fail_once_seq`);
  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER test_fail_once BEFORE INSERT ON conversation_processing
    FOR EACH ROW EXECUTE FUNCTION test_fail_once()`);
  try {
    await deliver(number, evolutionMessage(phone, "hello"));
    await until("the message", async () => (await messagesOf(phone)).length === 1);
    await until("the reply", () => sentTo(phone).length === 1);
    assert.equal((await messagesOf(phone)).filter((m) => m.senderType === "USER").length, 1);
  } finally {
    await prisma.$executeRawUnsafe(`DROP TRIGGER test_fail_once ON conversation_processing`);
    await prisma.$executeRawUnsafe(`DROP FUNCTION test_fail_once`);
    await prisma.$executeRawUnsafe(`DROP SEQUENCE test_fail_once_seq`);
  }
});

test("what staff type on the clinic's phone is recorded and pauses the AI", async () => {
  const phone = newPhone();
  const at = Date.now() - 60_000;
  await deliver(number, evolutionMessage(phone, "we will call you", { fromMe: true, at }));
  const message = await until("the message", async () => (await messagesOf(phone))[0]);
  assert.equal(message.senderType, "ADMIN");
  assert.equal(message.createdAt.getTime(), Math.floor(at / 1000) * 1000);
  const session = await until("the pause", () =>
    prisma.chatSession.findFirst({
      where: { conversationId: message.conversationId, aiEnabled: false },
    })
  );
  assert.ok(session);
});

test("linking a phone records which one it is", async () => {
  const phone = newPhone();
  outside.evolution = async (path) =>
    path === "/instance/fetchInstances" ? [{ ownerJid: `${phone}:3@s.whatsapp.net` }] : {};
  await deliver(number, { state: "open" }, "connection.update");
  await until(
    "the phone",
    async () =>
      (await prisma.whatsappConfig.findUnique({ where: { id: number.id } }))?.phone === phone
  );
});

// ─── Automations ──────────────────────────────────────────────────────────────

test("a due reminder is sent once, however often the sweep runs", async () => {
  const phone = newPhone();
  const patient = await makeMember(clinic.id, { role: "PATIENT" });
  await prisma.profile.update({ where: { id: patient.id }, data: { phone } });
  await prisma.conversation.create({
    data: { clinicId: clinic.id, channel: "WHATSAPP", userId: patient.id, whatsappPhone: phone },
  });
  await prisma.clinicAppointmentTemplate.create({
    data: {
      clinicId: clinic.id,
      purpose: "CONFIRM_REMINDER",
      templateName: "__custom__",
      languageCode: "ar",
      bodyText: "Your visit is soon",
      leadMinutes: 72 * 60,
    },
  });
  const { doctor, slot } = await makeBookableSlot(clinic);
  const { id } = await prisma.appointment.create({
    data: { clinicId: clinic.id, patientId: patient.id, doctorId: doctor.id, slotId: slot.id },
  });

  await Promise.all([processors().appointments(), processors().appointments()]);
  await until("the reminder", () => sentTo(phone).length > 0);
  await until(
    "the stamp",
    async () => (await prisma.appointment.findUnique({ where: { id } }))?.reminderSentAt
  );
  await processors().appointments();
  await sleep(500);
  assert.deepEqual(
    sentTo(phone).map((m) => m.text),
    ["Your visit is soon"]
  );
});

test("automations are spaced out within a clinic, not between clinics", async () => {
  await queues().get("automations").pause();
  const ids = Array.from({ length: 4 }, () => randomUUID());
  const due = ids.map((subjectId, i) => ({
    clinicId: i < 3 ? clinic.id : randomUUID(),
    purpose: "FEEDBACK_REQUEST" as const,
    subjectId,
  }));
  await queues().addAutomations(due);
  const jobs = await Promise.all(
    ids.map((id) => queues().get("automations").getJob(`a-FEEDBACK_REQUEST-${id}`))
  );
  assert.deepEqual(
    jobs.map((j) => j?.opts.delay ?? 0),
    [0, 3000, 6000, 0]
  );
  await queues().get("automations").obliterate({ force: true });
  await queues().get("automations").resume();
});

// ─── History import ───────────────────────────────────────────────────────────

/** A phone with these chats of `perChat` messages each, one page per message. */
function phoneWithChats(chats: string[], perChat: number, onPage = async () => {}) {
  outside.evolution = async (path, body) => {
    if (path.startsWith("/chat/findChats/")) {
      return chats.map((c) => ({ remoteJid: `${c}@s.whatsapp.net` }));
    }
    if (!path.startsWith("/chat/findMessages/")) return {};
    await onPage();
    const { remoteJid } = (body.where as { key: { remoteJid: string } }).key;
    const page = body.page as number;
    const record = evolutionMessage(remoteJid.split("@")[0], `old ${page}`, {
      id: `${remoteJid}-${page}`,
      at: Date.now() - (page + 1) * 60_000,
    });
    return { messages: { records: [record], pages: perChat } };
  };
}
const syncOf = (n: TestNumber) =>
  prisma.whatsappHistorySync.findUniqueOrThrow({ where: { whatsappConfigId: n.id } });

async function newNumber() {
  const other = await makeClinic();
  return makeNumber(other);
}

/** A voice note a member has just sent. */
async function makeStaffVoice() {
  const storagePath = `${clinic.id}/voices/${randomUUID()}.ogg`;
  const bytes = Buffer.from("sound");
  s3.objects.set(`patient-media/${storagePath}`, { bytes, contentType: "audio/ogg" });
  const voice = { storagePath, mimeType: "audio/ogg", durationSec: 4, status: "transcribing" };
  const { id } = await prisma.message.create({
    data: {
      clinic: { connect: { id: clinic.id } },
      conversation: { create: { clinicId: clinic.id, channel: "WHATSAPP" } },
      senderType: "ADMIN",
      content: "placeholder",
      metadata: { voice, reaction: "👍" },
    },
  });
  return id;
}
const voiceOf = async (id: string) => {
  const { content, metadata } = await prisma.message.findUniqueOrThrow({ where: { id } });
  const { voice, reaction } = metadata as { voice: { status: string }; reaction: string };
  return { content, status: voice.status, reaction };
};

test("a staff voice note is written down and charged once", async () => {
  const id = await makeStaffVoice();
  let calls = 0;
  outside.transcribe = async () => {
    if (++calls === 1) throw new Error("OpenAI is down");
    return "come at five";
  };
  await queues().addTranscripts([id]);
  await until("the transcript", async () => (await voiceOf(id)).status === "transcribed");
  assert.deepEqual(await voiceOf(id), {
    content: "come at five",
    status: "transcribed",
    reaction: "👍",
  });
  await transcribeStaffVoice(id);
  assert.equal(calls, 2);
  assert.equal(await prisma.aiUsageLog.count({ where: { messageId: id } }), 1);
});

test("a transcript whose job was lost is found again, and given up on when it can't be made", async () => {
  const id = await makeStaffVoice();
  assert.ok((await pendingStaffVoices()).includes(id));
  outside.transcribe = async () => {
    throw new Error("OpenAI is down");
  };
  const lastTry = { data: { messageId: id }, attemptsMade: 2, opts: { attempts: 3 } };
  await assert.rejects(processors().transcript(lastTry as Job<TranscriptJob>));
  assert.equal((await voiceOf(id)).status, "failed");
  assert.ok(!(await pendingStaffVoices()).includes(id));
});

test("a history import runs to the end and wakes nobody", async () => {
  const mine = await newNumber();
  const chats = [newPhone(), newPhone()];
  phoneWithChats(chats, 3);
  assert.ok((await startHistorySync(mine.clinicId, mine.id, "fresh")).ok);
  await processors().pendingHistory();
  await until("the end", async () => (await syncOf(mine)).status === "COMPLETED");
  assert.equal((await syncOf(mine)).messagesImported, 6);
  assert.equal((await messagesOf(chats[0], mine.clinicId)).length, 3);
  assert.equal(outside.prompts.length, 0);
});

test("an import can be stopped and continued without duplicates", async () => {
  const mine = await newNumber();
  const chats = [newPhone(), newPhone(), newPhone()];
  phoneWithChats(chats, 4, () => sleep(100));
  await startHistorySync(mine.clinicId, mine.id, "fresh");
  await processors().pendingHistory();
  await until("progress", async () => (await syncOf(mine)).nextIndex === 1);
  await stopHistorySync(mine.clinicId, mine.id);
  await sleep(600);
  const stopped = await syncOf(mine);
  assert.equal(stopped.status, "STOPPED");
  await sleep(300);
  assert.equal((await syncOf(mine)).messagesImported, stopped.messagesImported);
  assert.ok(stopped.nextIndex < 3);

  await startHistorySync(mine.clinicId, mine.id, "resume");
  await processors().pendingHistory();
  await until("the end", async () => (await syncOf(mine)).status === "COMPLETED");
  const all = await prisma.message.count({ where: { clinicId: mine.clinicId } });
  assert.equal(all, 12);
});

test("an import that keeps failing is marked as failed", async () => {
  const mine = await newNumber();
  const { runId } = await prisma.whatsappHistorySync.create({
    data: {
      clinicId: mine.clinicId,
      whatsappConfigId: mine.id,
      runId: randomUUID(),
      status: "RUNNING",
      since: new Date(),
    },
  });
  outside.evolution = async () => {
    throw new Error("unreachable");
  };
  const attempt = (attemptsMade: number) =>
    processors().history({
      data: { clinicId: mine.clinicId, configId: mine.id, runId },
      attemptsMade,
      opts: { attempts: 3 },
    } as never);
  await assert.rejects(attempt(0));
  assert.equal((await syncOf(mine)).status, "RUNNING");
  await assert.rejects(attempt(2));
  assert.equal((await syncOf(mine)).status, "FAILED");
});

// ─── The rest ─────────────────────────────────────────────────────────────────

test("housekeeping deletes what is long over, and keeps the rest", async () => {
  const profile = await makeProfile({ clinicId: clinic.id });
  const conversation = await prisma.conversation.create({
    data: { clinicId: clinic.id, channel: "WEB" },
  });
  const days = (n: number) => new Date(Date.now() + n * 24 * 60 * 60_000);
  for (const [name, expiresAt] of Object.entries({ over: days(-8), recent: days(-6) })) {
    await prisma.staffPendingAction.create({
      data: {
        clinicId: clinic.id,
        conversationId: conversation.id,
        actorId: profile.id,
        tool: name,
        args: {},
        summary: "",
        expiresAt,
      },
    });
  }
  for (const [tokenHash, expiresAt] of [
    [`over ${profile.id}`, days(-1)],
    [`live ${profile.id}`, days(1)],
  ] as const) {
    await prisma.userSession.create({ data: { userId: profile.id, tokenHash, expiresAt } });
  }

  await processors().housekeeping();
  const actions = await prisma.staffPendingAction.findMany({ where: { actorId: profile.id } });
  const sessions = await prisma.userSession.findMany({ where: { userId: profile.id } });
  assert.deepEqual(
    [...actions.map((a) => a.tool), ...sessions.map((s) => s.tokenHash)],
    ["recent", `live ${profile.id}`]
  );
});

test("every sweep is scheduled, and scheduled again if Redis forgets", async () => {
  const names = [
    "sweep-replies",
    "sweep-history",
    "sweep-alerts",
    "sweep-reports",
    "sweep-appointments",
    "sweep-housekeeping",
  ] as const;
  const scheduled = () =>
    Promise.all(names.map(async (n) => !!(await queues().get(n).getJobScheduler(n))));
  await until("the schedules", async () => (await scheduled()).every(Boolean));
  await queues().get("sweep-alerts").obliterate({ force: true });
  assert.ok(!(await scheduled()).every(Boolean));
  await api.app.get(WorkersService)["ensureSchedules"]();
  assert.ok((await scheduled()).every(Boolean));
});

// Last: it stops the server.
test("a shutdown lets a reply finish, and an import continue later", async () => {
  const phone = newPhone();
  const mine = await newNumber();
  phoneWithChats([newPhone()], 200, () => sleep(50));
  outside.answer = async () => {
    await sleep(1500);
    return "just in time";
  };
  await startHistorySync(mine.clinicId, mine.id, "fresh");
  await processors().pendingHistory();
  await until("the import", async () => (await messagesOf("", mine.clinicId)).length > 0);
  await deliver(number, evolutionMessage(phone, "hello"));
  await until("the model call", () => outside.prompts.length === 1);

  await api.close();
  assert.deepEqual(
    sentTo(phone).map((m) => m.text),
    ["just in time"]
  );
  const sync = await syncOf(mine);
  assert.equal(sync.status, "RUNNING");
  assert.ok(sync.messagesImported < 200);
});
