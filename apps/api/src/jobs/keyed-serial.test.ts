import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { KeyedSerial } from "./keyed-serial";

test("keeps the order within a key, and lets other keys through", async () => {
  const serial = new KeyedSerial();
  const done: string[] = [];
  const task = (name: string, ms: number) => async () => {
    await sleep(ms);
    done.push(name);
  };
  await Promise.all([
    serial.run("a", task("a1", 40)),
    serial.run("a", task("a2", 0)),
    serial.run("b", task("b1", 10)),
  ]);
  assert.deepEqual(done, ["b1", "a1", "a2"]);
  assert.equal(serial["tails"].size, 0);
});

test("a failure reaches its caller and doesn't stop the next task", async () => {
  const serial = new KeyedSerial();
  const failed = serial.run("a", () => Promise.reject(new Error("no")));
  const next = serial.run("a", async () => "ok");
  await assert.rejects(failed, /no/);
  assert.equal(await next, "ok");
});
