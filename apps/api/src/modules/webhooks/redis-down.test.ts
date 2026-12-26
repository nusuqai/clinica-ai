import assert from "node:assert/strict";
import { createServer, connect, type Server, type Socket } from "node:net";
import { after, before, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { makeClinic } from "@clinica/core/testing/db";
import { QueuesService } from "../../core/queue/queues.service";
import { startTestApi, type TestApi } from "../../testing/api";
import {
  evolutionEvent,
  evolutionMessage,
  makeNumber,
  type TestNumber,
} from "../../testing/whatsapp";

// A door in front of the real Redis that this file can open and shut.
const redis = new URL(process.env.REDIS_URL!);
const sockets = new Set<Socket>();
let door: Server;
let port = 0;
let api: TestApi;
let number: TestNumber;

async function open() {
  door = createServer((client) => {
    const upstream = connect(Number(redis.port), redis.hostname);
    for (const s of [client, upstream]) {
      sockets.add(s);
      s.on("error", () => {});
      s.on("close", () => (client.destroy(), upstream.destroy(), sockets.delete(s)));
    }
    client.pipe(upstream).pipe(client);
  });
  await new Promise<void>((resolve) => door.listen(port, "127.0.0.1", resolve));
  port = (door.address() as { port: number }).port;
}
function shut() {
  door.close();
  sockets.forEach((s) => s.destroy());
}

before(async () => {
  await open();
  shut();
  process.env.REDIS_URL = `redis://127.0.0.1:${port}`;
  api = await startTestApi();
  number = await makeNumber(await makeClinic());
});
after(() => api.close());

const deliver = () =>
  api.call(`evolution/webhook/${number.token}`, {
    method: "POST",
    body: evolutionEvent(number, evolutionMessage("201000000009", "hi")),
  });

test("without Redis the API runs, and asks WhatsApp to send messages again later", async () => {
  assert.equal((await api.call("health/ready")).status, 200);
  assert.equal((await deliver()).status, 503);

  await open();
  let status = 0;
  for (let i = 0; i < 100 && status !== 200; i++, await sleep(100))
    status = (await deliver()).status;
  assert.equal(status, 200, "recovers by itself");
  const stored = await api.app.get(QueuesService).get("inbound").count();
  assert.ok(stored > 0);

  shut();
  await sleep(100);
  const started = Date.now();
  assert.equal((await deliver()).status, 503);
  assert.ok(Date.now() - started < 6000);
});
