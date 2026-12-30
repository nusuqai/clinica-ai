import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { encryptSecret } from "@clinica/core/lib/crypto/secret-box";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic } from "@clinica/core/testing/db";
import { QueuesService } from "../../core/queue/queues.service";
import { startTestApi, type TestApi } from "../../testing/api";
import {
  evolutionEvent,
  evolutionMessage,
  makeNumber,
  type TestNumber,
} from "../../testing/whatsapp";

// Jobs are off here: these tests look at what a webhook leaves on the queue.
let api: TestApi;
let evolution: TestNumber;
const META = { token: randomUUID(), verify: "verify-me", secret: "EAAG-access-token" };
const phoneNumberId = `id-${randomUUID()}`;

before(async () => {
  api = await startTestApi();
  const clinic = await makeClinic();
  evolution = await makeNumber(clinic);
  await prisma.whatsappConfig.create({
    data: {
      clinicId: clinic.id,
      provider: "META_CLOUD",
      phoneNumberId,
      wabaId: "waba",
      accessTokenCipher: encryptSecret(META.secret),
      webhookToken: META.token,
      verifyToken: META.verify,
    },
  });
});
const inbound = () => api.app.get(QueuesService).get("inbound");
beforeEach(() => inbound().obliterate({ force: true }));
after(() => api.close());

const queued = async () => (await inbound().getJobs()).map((j) => j.data);

const metaEvent = (id = phoneNumberId, messages: unknown[] = [text("hello")]) =>
  JSON.stringify({
    object: "whatsapp_business_account",
    entry: [
      {
        changes: [
          {
            field: "messages",
            value: {
              metadata: { phone_number_id: id, display_phone_number: "+20 100 000 0001" },
              contacts: [{ wa_id: "201000000002", profile: { name: "Patient" } }],
              messages,
            },
          },
        ],
      },
    ],
  });
const text = (body: string, id = `wamid.${randomUUID()}`) => ({
  from: "201000000002",
  id,
  timestamp: "1700000000",
  type: "text",
  text: { body },
});
const post = (path: string, body: string) => api.call(path, { method: "POST", body });
const meta = `meta/whatsapp/webhook/${META.token}`;

/** The handshake answers plain text, which `call` can't read. */
async function handshake(token: string, query: Record<string, string>) {
  const path = `meta/whatsapp/webhook/${token}?${new URLSearchParams(query)}`;
  const res = await api.open(path);
  let body = "";
  for await (const chunk of res) body += chunk;
  return { status: res.statusCode, type: res.headers["content-type"], body };
}

test("Meta's handshake gets the bare challenge, and only with the right token", async () => {
  const query = {
    "hub.mode": "subscribe",
    "hub.verify_token": META.verify,
    "hub.challenge": "12345",
  };
  const ok = await handshake(META.token, query);
  assert.deepEqual([ok.status, ok.body], [200, "12345"]);
  assert.match(ok.type ?? "", /^text\/plain/);
  assert.equal((await handshake(META.token, { ...query, "hub.verify_token": "no" })).status, 403);
  assert.equal((await handshake(META.token, { ...query, "hub.mode": "other" })).status, 403);
  assert.equal((await handshake(randomUUID(), query)).status, 403);
  assert.equal((await handshake(randomUUID(), {})).status, 200);
});

test("an unknown token is refused and nothing is queued", async () => {
  const token = randomUUID();
  assert.equal((await post(`meta/whatsapp/webhook/${token}`, metaEvent())).status, 404);
  const event = evolutionEvent(evolution, evolutionMessage("201000000003", "hi"));
  assert.equal((await post(`evolution/webhook/${token}`, event)).status, 404);
  // A number's token works only for its own provider.
  assert.equal((await post(`evolution/webhook/${META.token}`, event)).status, 404);
  assert.equal((await post(`meta/whatsapp/webhook/${evolution.token}`, metaEvent())).status, 404);
  assert.deepEqual(await queued(), []);
});

test("an event for another number is accepted but ignored", async () => {
  assert.equal((await post(meta, metaEvent("someone-else"))).status, 200);
  const event = JSON.stringify({
    event: "messages.upsert",
    instance: "wa-someone-else",
    data: evolutionMessage("201000000003", "hi"),
  });
  assert.equal((await post(`evolution/webhook/${evolution.token}`, event)).status, 200);
  assert.deepEqual(await queued(), []);
});

test("a message is queued once, without the number's access token", async () => {
  const event = metaEvent(phoneNumberId, [text("hello", "wamid.same"), text("bye", "wamid.2")]);
  assert.equal((await post(meta, event)).status, 200);
  assert.equal((await post(meta, event)).status, 200);
  const jobs = await queued();
  assert.equal(jobs.length, 2);
  assert.deepEqual(new Set(jobs.map((j) => j.envelope.message.text)), new Set(["hello", "bye"]));
  assert.ok(!JSON.stringify(jobs).includes(META.secret));

  const number = await prisma.whatsappConfig.findUnique({ where: { webhookToken: META.token } });
  assert.equal(number?.phone, "201000000001");
});

test("events with nothing in them are accepted and leave nothing to do", async () => {
  assert.equal((await post(meta, metaEvent(phoneNumberId, []))).status, 200);
  for (const body of ["{}", "[]"]) assert.equal((await post(meta, body)).status, 200);
  const opening = evolutionEvent(evolution, { state: "connecting" }, "connection.update");
  assert.equal((await post(`evolution/webhook/${evolution.token}`, opening)).status, 200);
  assert.deepEqual(await queued(), []);
});

test("a number that loses its phone, and what became of a sent message, are queued", async () => {
  const to = `evolution/webhook/${evolution.token}`;
  const close = evolutionEvent(evolution, { state: "close" }, "connection.update");
  assert.equal((await post(to, close)).status, 200);
  const read = { keyId: "sent-1", remoteJid: "201@s.whatsapp.net", fromMe: true, status: "READ" };
  assert.equal((await post(to, evolutionEvent(evolution, read, "messages.update"))).status, 200);
  const status = { id: "wamid.sent", status: "delivered", timestamp: "1700000000" };
  const receipt = JSON.parse(metaEvent(phoneNumberId, [])) as {
    entry: { changes: { value: Record<string, unknown> }[] }[];
  };
  receipt.entry[0].changes[0].value.statuses = [status];
  assert.equal((await post(meta, JSON.stringify(receipt))).status, 200);
  assert.deepEqual((await queued()).map((j) => j.kind).sort(), ["status", "status", "unlinked"]);
});

test("both directions of a chat are queued as what they are", async () => {
  const event = evolutionEvent(evolution, [
    evolutionMessage("201000000003", "from the patient"),
    evolutionMessage("201000000003", "from the clinic", { fromMe: true }),
  ]);
  assert.equal((await post(`evolution/webhook/${evolution.token}`, event)).status, 200);
  assert.deepEqual((await queued()).map((j) => j.kind).sort(), ["patient", "phone"]);
});

test("a large event fits", async () => {
  const event = metaEvent(phoneNumberId, [text("x".repeat(1024 * 1024))]);
  assert.equal((await post(meta, event)).status, 200);
  assert.equal((await queued()).length, 1);
});
