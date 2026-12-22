import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startFakeS3 } from "../testing/s3";
import { presignUrl, S3 } from "./s3";

let server: Awaited<ReturnType<typeof startFakeS3>>;
let s3: S3;
before(async () => {
  server = await startFakeS3();
  s3 = new S3(server.config);
});
after(() => server.close());

// "Authenticating Requests: Using Query Parameters" in the AWS S3 API reference.
test("signs exactly like AWS's published example", () => {
  const url = presignUrl(
    {
      region: "us-east-1",
      accessKeyId: "AKIAIOSFODNN7EXAMPLE",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    },
    {
      method: "GET",
      url: "https://examplebucket.s3.amazonaws.com/test.txt",
      expiresIn: 86400,
      now: new Date("2013-05-24T00:00:00Z"),
    }
  );
  assert.equal(
    new URL(url).searchParams.get("X-Amz-Signature"),
    "aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404"
  );
});

test("stores, reads, looks up and deletes an object with an awkward name", async () => {
  const key = "a folder/ملف (1)+&.txt";
  await s3.put("b", key, Buffer.from("hello"), "text/plain");
  assert.deepEqual(await s3.head("b", key), { size: 5, contentType: "text/plain" });
  assert.equal((await s3.get("b", key))?.bytes.toString(), "hello");
  assert.deepEqual([...(await s3.list("b"))], [[key, 5]]);
  await s3.delete("b", key);
  assert.equal(await s3.head("b", key), null);
  assert.equal(await s3.get("b", key), null);
});

test("lists every page", async () => {
  for (let i = 0; i < 5; i++) await s3.put("pages", `f${i}`, Buffer.alloc(i + 1), "text/plain");
  assert.equal((await s3.list("pages")).size, 5);
});

test("retries when storage is briefly unavailable, and reports a lasting refusal", async () => {
  server.failures.push(503, 503);
  await s3.put("b", "retry", Buffer.from("x"), "text/plain");
  assert.ok(await s3.head("b", "retry"));
  const wrong = new S3({ ...server.config, secretAccessKey: "nope" });
  await assert.rejects(wrong.get("b", "retry"), /403 SignatureDoesNotMatch/);
});
