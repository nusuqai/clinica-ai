import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeMember, type TestClinic } from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;
let manager: string;
let reader: string;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
  const staff = async (permissions: string[]) =>
    (await makeMember(a.id, { role: "STAFF", permissions })).id;
  [manager, reader] = await Promise.all([
    staff(["messages", "quick_replies"]),
    staff(["messages"]),
  ]);
});
after(() => api.close());

const send = (user: string, method: string, path: string, body?: unknown) =>
  api.call(path, {
    user,
    clinic: a,
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
const reply = { title: "Hours", content: "9 to 5" };

test("the inbox team reads the pool; only managers change it", async () => {
  const { status, body } = await send(manager, "POST", "quick-replies", reply);
  assert.equal(status, 201);
  const path = `quick-replies/${body.id}`;
  for (const [method, p] of [
    ["POST", "quick-replies"],
    ["PUT", path],
    ["DELETE", path],
  ]) {
    assert.equal(
      (await send(reader, method, p, method === "DELETE" ? undefined : reply)).status,
      403,
      method
    );
  }
  const list = async (user: string) => {
    const res = await send(user, "GET", "quick-replies");
    return res.body as { items: { title: string }[]; canManage: boolean };
  };
  const seen = await list(reader);
  assert.deepEqual([seen.items.map((i) => i.title), seen.canManage], [["Hours"], false]);
  assert.equal((await list(manager)).canManage, true);

  assert.equal((await send(manager, "PUT", path, { ...reply, title: "Times" })).status, 200);
  assert.equal((await list(reader)).items[0].title, "Times");
  assert.equal((await send(manager, "DELETE", path)).status, 200);
  assert.equal((await list(reader)).items.length, 0);
});

test("another clinic's reply is not found, nor is its image", async () => {
  const theirs = await prisma.quickReply.create({
    data: { clinicId: b.id, title: "T", content: "C", mediaPath: `${b.id}/quick-replies/x.png` },
  });
  assert.equal((await send(manager, "PUT", `quick-replies/${theirs.id}`, reply)).status, 422);
  assert.equal((await send(manager, "DELETE", `quick-replies/${theirs.id}`)).status, 422);
  assert.equal((await send(manager, "GET", `quick-replies/${theirs.id}/media`)).status, 404);
  // Nor can its file be attached to one of ours.
  const media = { path: `${b.id}/quick-replies/x.png`, mimeType: "image/png" };
  assert.equal((await send(manager, "POST", "quick-replies", { ...reply, media })).status, 422);
});

test("a reply needs text or an image, and the image stays unless removed", async () => {
  assert.equal(
    (await send(manager, "POST", "quick-replies", { title: "T", content: " " })).status,
    422
  );
  assert.equal((await send(manager, "POST", "quick-replies", { content: "x" })).status, 400);
  const mediaPath = `${a.id}/quick-replies/${randomUUID()}.png`;
  const { id } = await prisma.quickReply.create({
    data: { clinicId: a.id, title: "T", content: "C", mediaPath },
  });
  const edit = (body: object) =>
    send(manager, "PUT", `quick-replies/${id}`, { title: "T", content: "", ...body });
  assert.equal((await edit({ removeMedia: true })).status, 422);
  assert.equal((await edit({})).status, 200);
  assert.equal((await prisma.quickReply.findUniqueOrThrow({ where: { id } })).mediaPath, mediaPath);

  const image = await api.open(`quick-replies/${id}/media`, { user: reader, clinic: a });
  // Found and allowed; there is no storage behind the tests to link to.
  assert.equal(image.statusCode, 502);
  image.resume();
});

test("an upload slot is for images only", async () => {
  const slot = (mimeType: string) =>
    send(manager, "POST", "quick-replies/uploads", { mimeType, size: 1000 });
  assert.equal((await slot("application/pdf")).status, 400);
  assert.equal((await slot("image/png")).status, 201);
});
