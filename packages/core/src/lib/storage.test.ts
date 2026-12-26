import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startFakeS3 } from "../testing/s3";
import * as storage from "./storage";

let server: Awaited<ReturnType<typeof startFakeS3>>;
before(async () => {
  server = await startFakeS3();
  Object.assign(process.env, server.env(), {
    CLINIC_ASSETS_PUBLIC_URL: "https://assets.example.com/",
  });
});
after(() => server.close());

/** What the browser does with an upload slot. */
const upload = (target: storage.UploadTarget, body: string, contentType = target.contentType) =>
  fetch(target.url, { method: "PUT", body, headers: { "content-type": contentType } });

const slot = (mimeType: string, size: number) =>
  storage.createPatientMediaUploadUrl({ clinicId: "c1", conversationId: "v1", mimeType, size });

test("a browser upload is accepted only with the signed type and size", async () => {
  const target = await slot("audio/ogg; codecs=opus", 5);
  assert.match(target.path, /^c1\/v1\/[0-9a-f-]{36}\.ogg$/);
  assert.equal((await upload(target, "hello", "text/html")).status, 403);
  assert.equal((await upload(target, "much longer")).status, 403);
  assert.equal(await storage.statPatientMedia(target.path), null);
  assert.equal((await upload(target, "hello")).status, 200);
  assert.deepEqual(await storage.statPatientMedia(target.path), {
    size: 5,
    contentType: "audio/ogg",
  });
});

test("an upload slot can't be used for another file", async () => {
  const [a, b] = await Promise.all([slot("image/png", 5), slot("image/png", 5)]);
  const moved = { ...a, url: a.url.replace(a.path, b.path) };
  assert.equal((await upload(moved, "hello")).status, 403);
});

test("a path can't climb out of its folder", async () => {
  const bytes = Buffer.from("secret");
  await storage.uploadPatientMedia({
    clinicId: "c2",
    conversationId: "v2",
    bytes,
    contentType: "text/plain",
  });
  const [theirs] = [...server.objects.keys()].filter((k) => k.includes("/c2/v2/"));
  const climbing = `c1/v1/../../${theirs.split("/").slice(1).join("/")}`;
  assert.equal(await storage.statPatientMedia(climbing), null);
  assert.equal(await storage.downloadPatientMedia(climbing), null);
});

test("empty and oversized files get no slot", async () => {
  await assert.rejects(slot("image/png", 0));
  await assert.rejects(slot("image/png", storage.PATIENT_MEDIA_MAX_BYTES + 1));
  await assert.rejects(slot("image/png", Number.NaN));
});

test("a type we don't know is stored as a plain download", async () => {
  for (const type of ["text/html", "constructor"]) {
    const target = await slot(type, 5);
    assert.equal(target.contentType, "application/octet-stream");
    assert.match(target.path, /\.bin$/);
  }
});

test("server media reads back through a signed URL until it is deleted", async () => {
  const stored = await storage.uploadPatientMedia({
    clinicId: "c1",
    conversationId: "v1",
    bytes: Buffer.from("voice"),
    contentType: "audio/ogg; codecs=opus",
  });
  assert.equal((await storage.downloadPatientMedia(stored.path))?.toString(), "voice");
  const url = await storage.getPatientMediaSignedUrl(stored.path);
  const res = await fetch(url!);
  assert.equal(res.headers.get("content-type"), "audio/ogg");
  assert.equal(await res.text(), "voice");
  assert.equal((await fetch(url!.split("?")[0])).status, 403);

  assert.equal(await storage.deletePatientMediaObject(stored.path), true);
  assert.equal(await storage.getPatientMediaSignedUrl(stored.path), null);
});

test("attachments and logos keep their paths", async () => {
  const file = { fileName: "Scan.PDF", mimeType: "application/pdf", size: 5 };
  const owner = { clinicId: "c1", kind: "appointments", id: "a1" } as const;
  const visit = await storage.createAttachmentUploadUrl(owner, file);
  assert.match(visit.path, /^c1\/appointments\/a1\/[0-9a-f-]{36}\.pdf$/);
  assert.ok(storage.isAttachmentPathOf(owner, visit.path));
  for (const other of [
    visit.path.replace("a1", "a2"),
    visit.path.replace("a1/", "a1/../a2/"),
    `${visit.path}/x`,
  ]) {
    assert.ok(!storage.isAttachmentPathOf(owner, other), other);
  }
  const caseOwner = { clinicId: "c1", kind: "operations", id: "o1" } as const;
  const operation = await storage.createAttachmentUploadUrl(caseOwner, file);
  assert.match(operation.path, /^c1\/operations\/o1\/[0-9a-f-]{36}\.pdf$/);

  const logo = await storage.createClinicLogoUploadUrl({
    scope: "new",
    mimeType: "image/png",
    size: 5,
  });
  assert.equal(logo.publicUrl, `https://assets.example.com/${logo.path}`);
  assert.equal((await upload(logo, "hello")).status, 200);
  assert.ok(server.objects.has(`clinic-assets/${logo.path}`));
});
