import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { hashSecret, newToken } from "@clinica/core/lib/auth/secrets";
import { prisma } from "@clinica/core/lib/prisma";
import { makeClinic, makeMember, makeProfile, type TestClinic } from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

let api: TestApi;
let a: TestClinic;
let b: TestClinic;

before(async () => {
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
});
after(() => api.close());

type Session = {
  user: { id: string } | null;
  clinic: { id: string } | null;
  member: { role: string; permissions: string[]; viaPlatformAdmin: boolean } | null;
};
const session = async (user?: string, clinic?: TestClinic) => {
  const { status, body } = await api.call("session", { user, clinic });
  assert.equal(status, 200);
  return body as unknown as Session;
};

test("a visitor: the clinic whose site it is, and nobody", async () => {
  const visitor = await session(undefined, a);
  assert.deepEqual([visitor.user, visitor.clinic?.id, visitor.member], [null, a.id, null]);
  assert.deepEqual(await session(), { user: null, clinic: null, member: null });
  const closed = await makeClinic({ isActive: false });
  assert.equal((await session(undefined, closed)).clinic, null);
});

test("a member: their role and permissions here, and none elsewhere", async () => {
  const { id } = await makeMember(a.id, { role: "STAFF", permissions: ["offers"] });
  const here = await session(id, a);
  assert.deepEqual([here.user?.id, here.member?.role], [id, "STAFF"]);
  assert.deepEqual(here.member?.permissions, ["offers"]);
  assert.equal((await session(id, b)).member, null);
});

test("a platform admin acts as an admin of any clinic", async () => {
  const { id } = await makeProfile({ isPlatformAdmin: true });
  const inside = await session(id, b);
  assert.deepEqual([inside.member?.role, inside.member?.viaPlatformAdmin], ["ADMIN", true]);
  assert.equal((await session(id)).member, null);
});

test("an emailed link is checked for its own kind, until it expires", async () => {
  const { id: userId } = await makeMember(a.id, { role: "ADMIN" });
  const token = newToken();
  const link = await prisma.authToken.create({
    data: {
      userId,
      kind: "PASSWORD",
      tokenHash: hashSecret(token),
      expiresAt: new Date(Date.now() + 60_000),
    },
  });
  const check = async (body: object) => {
    const res = await api.call("auth/links/check", {
      clinic: a,
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.status === 200 ? res.body.valid : res.status;
  };
  assert.equal(await check({ token, kind: "PASSWORD" }), true);
  assert.equal(await check({ token, kind: "EMAIL_CHANGE" }), false);
  assert.equal(await check({ token: newToken(), kind: "PASSWORD" }), false);
  assert.equal(await check({ token, kind: "nonsense" }), 400);
  await prisma.authToken.update({ where: { id: link.id }, data: { expiresAt: new Date(0) } });
  assert.equal(await check({ token, kind: "PASSWORD" }), false);
});

test("how long until another sign-up code", async () => {
  const path = "auth/register/resend?email=someone%40example.test";
  assert.deepEqual((await api.call(path, { clinic: a })).body, { retryAfter: 0 });
  assert.equal((await api.call(path)).status, 404);
  assert.equal((await api.call("auth/register/resend", { clinic: a })).status, 400);
});
