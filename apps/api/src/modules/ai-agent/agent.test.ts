import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeMember, makeProfile, type TestClinic } from "@clinica/core/testing/db";
import { startFakeS3 } from "@clinica/core/testing/s3";
import { startTestApi, type Call, type TestApi } from "../../testing/api";
import { outside } from "../../testing/outside-world";
import { giveAgent } from "../../testing/whatsapp";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let s3: Awaited<ReturnType<typeof startFakeS3>>;

before(async () => {
  s3 = await startFakeS3();
  Object.assign(process.env, s3.env());
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  await Promise.all([giveAgent(a), giveAgent(b)]);
  outside.answer = async () => "a reply";
});
beforeEach(() => (outside.prompts = []));
after(async () => {
  await api.close();
  await s3.close();
});

const say = (path: string, body: unknown, options: Call) =>
  api.call(path, { method: "POST", body: JSON.stringify(body), ...options });

function record(path: string, bytes: number, options: Call, fields: Record<string, string> = {}) {
  const boundary = "----test";
  const head = Object.entries(fields)
    .map(([k, v]) => `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`)
    .join("");
  const body = Buffer.concat([
    Buffer.from(
      `${head}--${boundary}\r\nContent-Disposition: form-data; name="audio"; filename="a.webm"\r\nContent-Type: audio/webm\r\n\r\n`
    ),
    Buffer.alloc(bytes, 1),
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  return api.call(path, {
    method: "POST",
    body,
    headers: {
      "content-type": `multipart/form-data; boundary=${boundary}`,
      "content-length": String(body.length),
    },
    ...options,
  });
}

test("a visitor chats with the clinic of the site they are on, and only there", async () => {
  const first = await say("agent/chat", { message: "hello" }, { clinic: a });
  assert.equal(first.status, 200);
  assert.equal(first.body.reply, "a reply");
  const { conversationId } = first.body as { conversationId: string };

  const second = await say("agent/chat", { message: "zebra", conversationId }, { clinic: a });
  assert.equal(second.body.conversationId, conversationId);

  // The same id on another clinic's site must not open this conversation.
  const elsewhere = await say("agent/chat", { message: "hi", conversationId }, { clinic: b });
  assert.equal(elsewhere.status, 200);
  assert.notEqual(elsewhere.body.conversationId, conversationId);
  assert.ok(!outside.prompts.at(-1)!.includes("zebra"));

  assert.equal((await say("agent/chat", { message: "hello" }, {})).status, 401);
});

test("a member's messages go to their own conversation, whatever id they send", async () => {
  const [one, two] = await Promise.all([
    makeMember(a.id, { role: "PATIENT" }),
    makeMember(a.id, { role: "PATIENT" }),
  ]);
  const mine = await say("agent/chat", { message: "hello" }, { clinic: a, user: one.id });
  const { conversationId } = mine.body as { conversationId: string };
  const theirs = await say(
    "agent/chat",
    { message: "hello", conversationId },
    { clinic: a, user: two.id }
  );
  assert.notEqual(theirs.body.conversationId, conversationId);
  const row = await prisma.conversation.findUnique({ where: { id: conversationId } });
  assert.equal(row?.userId, one.id);

  // And a visitor can't continue it either.
  const guest = await say("agent/chat", { message: "x", conversationId }, { clinic: a });
  assert.notEqual(guest.body.conversationId, conversationId);
});

test("bad messages are refused; a bad conversation id starts a new one", async () => {
  for (const body of [{}, { message: "  " }, { message: 5 }, { message: "x".repeat(10_001) }]) {
    assert.equal((await say("agent/chat", body, { clinic: a })).status, 400);
  }
  const body = { message: "hello", conversationId: "not-an-id" };
  assert.equal((await say("agent/chat", body, { clinic: a })).status, 200);
});

test("another site can't make a visitor's browser write here", async () => {
  const headers = { origin: `http://${b.slug}.localhost:3000` };
  assert.equal((await say("agent/chat", { message: "x" }, { clinic: a, headers })).status, 403);
});

test("the team assistant is for the clinic's own team", async () => {
  const call = (user: string | undefined, clinic = a) =>
    say("agent/staff/chat", { message: "hello" }, { clinic, user });
  const admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  assert.equal((await call(undefined)).status, 401);
  assert.equal((await call((await makeMember(a.id, { role: "PATIENT" })).id)).status, 403);
  assert.equal((await call((await makeProfile({ isPlatformAdmin: true })).id)).status, 403);
  assert.equal((await call(admin, b)).status, 403);
  const own = await call(admin);
  assert.equal(own.status, 200);
  assert.equal(typeof own.body.reply, "string");
});

test("the chat opens with what was said before, for its own people only", async () => {
  const texts = (body: Record<string, unknown>) =>
    (body.messages as { content: string }[]).map((m) => m.content);
  const read = (path: string, user?: string, clinic = a) =>
    api.call(`agent/${path}`, { clinic, user });

  const patient = (await makeMember(a.id, { role: "PATIENT" })).id;
  const own = await say("agent/chat", { message: "from me" }, { clinic: a, user: patient });
  const mine = await read("messages", patient);
  assert.deepEqual(
    [mine.body.conversationId, texts(mine.body)],
    [own.body.conversationId, ["from me", "a reply"]]
  );

  const guest = await say("agent/chat", { message: "visiting" }, { clinic: a });
  const visit = `guest/${guest.body.conversationId}/messages`;
  assert.deepEqual(texts((await read(visit)).body), ["visiting", "a reply"]);
  assert.equal((await read(visit, undefined, b)).status, 404);
  // An account's conversation never opens by its id.
  assert.equal((await read(`guest/${own.body.conversationId}/messages`)).status, 404);
  assert.equal((await read("guest/nonsense/messages")).status, 404);

  const admin = (await makeMember(a.id, { role: "ADMIN" })).id;
  await say("agent/staff/chat", { message: "team" }, { clinic: a, user: admin });
  assert.deepEqual(texts((await read("staff/messages", admin)).body), ["team", "a reply"]);
  assert.equal((await read("staff/messages", patient)).status, 403);
  assert.equal((await read("messages", admin)).status, 403);
  assert.equal((await read("messages")).status, 401);
});

test("a recording is accepted up to 25 MB", async () => {
  // Storage is unreachable in tests, so the answer is the "didn't catch that" notice.
  const ok = await record("agent/voice", 2000, { clinic: a }, { conversationId: "nonsense" });
  assert.equal(ok.status, 200);
  assert.equal(typeof ok.body.reply, "string");
  assert.equal(typeof ok.body.conversationId, "string");
  assert.equal((await record("agent/voice", 0, { clinic: a })).status, 400);
  assert.equal((await record("agent/voice", 25 * 1024 * 1024 + 1, { clinic: a })).status, 413);
  assert.equal((await record("agent/voice", 2000, {})).status, 401);
  assert.equal((await record("agent/staff/voice", 2000, { clinic: a })).status, 401);
});

test("a recording plays only for the owner of its conversation", async () => {
  const [owner, other] = await Promise.all([
    makeMember(a.id, { role: "PATIENT" }),
    makeMember(a.id, { role: "PATIENT" }),
  ]);
  const conversation = await prisma.conversation.create({
    data: { clinicId: a.id, channel: "WEB", userId: owner.id },
  });
  const message = (metadata: object) =>
    prisma.message.create({
      data: {
        conversationId: conversation.id,
        clinicId: a.id,
        senderType: "USER",
        content: "",
        metadata,
      },
    });
  s3.objects.set("patient-media/x/y.webm", {
    bytes: Buffer.from("sound"),
    contentType: "audio/webm",
  });
  const voice = await message({ voice: { storagePath: "x/y.webm" } });
  const plain = await message({});
  const play = (id: string, user?: string) => api.open(`agent/media/${id}`, { clinic: a, user });

  const mine = await play(voice.id, owner.id);
  assert.equal(mine.statusCode, 302);
  assert.match(mine.headers.location ?? "", /x\/y\.webm/);
  assert.equal((await play(voice.id)).statusCode, 401);
  assert.equal((await play(voice.id, other.id)).statusCode, 404);
  assert.equal((await play(plain.id, owner.id)).statusCode, 404);
  assert.equal((await play(randomUUID(), owner.id)).statusCode, 404);
  assert.equal((await play("nonsense", owner.id)).statusCode, 404);
});
