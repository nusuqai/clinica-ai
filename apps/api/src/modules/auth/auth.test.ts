import "reflect-metadata";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, mock, test } from "node:test";
import { Role } from "@prisma/client";
import { SESSION_COOKIE, SIGNUP_COOKIE } from "@clinica/core/lib/auth/cookies";
import { hashPassword } from "@clinica/core/lib/auth/password";
import { ROOT_DOMAIN } from "@clinica/core/lib/clinic-url";
import { sendEmailChange } from "@clinica/core/lib/email/send-auth-email";
import { prisma } from "@clinica/core/lib/prisma";
import { createAccount } from "@clinica/core/server/services/accounts";
import { purgeExpiredAuth } from "@clinica/core/server/services/auth";
import { makeClinic, makeProfile, type TestClinic } from "@clinica/core/testing/db";
import { startTestApi, type TestApi } from "../../testing/api";

const PASSWORD = "correct-horse";
let api: TestApi;
let a: TestClinic;
let b: TestClinic;

// Everything "sent" lands here instead of at Resend.
const inbox: { to: string; html: string }[] = [];
let mailWorks = true;

before(async () => {
  process.env.RESEND_API_KEY = "test";
  mock.method(globalThis, "fetch", async (_url: unknown, init: RequestInit) => {
    if (!mailWorks) return Response.json({ name: "error", message: "down" }, { status: 500 });
    inbox.push(JSON.parse(String(init.body)));
    return Response.json({ id: "mail" });
  });
  api = await startTestApi();
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
});
after(() => api.close());

const newEmail = () => `${randomUUID()}@example.com`;
let phones = Date.now() % 1e8;
const newPhone = () => `9665${String(++phones).padStart(8, "0")}`;
let ips = 0;

/** A browser with its own cookies and address, on a clinic's site or (null) the root. */
function browser(clinic: TestClinic | null, ip = `10.0.${process.pid % 250}.${++ips}`) {
  const jar = new Map<string, string>();
  return {
    jar,
    on: (other: TestClinic | null) => {
      const next = browser(other, ip);
      jar.forEach((v, k) => next.jar.set(k, v));
      return next;
    },
    async request(method: string, path: string, body?: object, headers?: Record<string, string>) {
      const res = await api.open(path, {
        clinic: clinic ?? undefined,
        method,
        body: body && JSON.stringify(body),
        headers: {
          "x-forwarded-for": ip,
          cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
          ...headers,
        },
      });
      for (const line of res.headers["set-cookie"] ?? []) {
        const [name, value] = line.split(";")[0].split("=");
        if (value) jar.set(name, value);
        else jar.delete(name);
        assert.match(line, /HttpOnly/);
        assert.doesNotMatch(line, /Domain=/i);
      }
      let text = "";
      for await (const chunk of res) text += chunk;
      return { status: res.statusCode!, body: JSON.parse(text) };
    },
    post(path: string, body: object = {}, headers?: Record<string, string>) {
      return this.request("POST", `auth/${path}`, body, headers);
    },
    login(email: string, password = PASSWORD) {
      return this.post("login", { email, password });
    },
    async meStatus() {
      return (await this.request("GET", "me")).status;
    },
  };
}

async function account(clinic: TestClinic, role: Role = Role.PATIENT, email = newEmail()) {
  const passwordHash = await hashPassword(PASSWORD);
  const id = await createAccount(prisma, {
    clinicId: clinic.id,
    fullName: "x",
    email,
    passwordHash,
    role,
  });
  return { id, email };
}

/** Mail is sent after the reply for password resets, so wait for it. */
async function mailTo(email: string, count = 1) {
  for (let i = 0; i < 100; i++) {
    const mails = inbox.filter((m) => m.to === email);
    if (mails.length >= count) return mails.at(-1)!.html;
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error("no mail arrived");
}
const codeIn = (html: string) => html.match(/>\s*(\d{6})\s*</)![1];
const linkIn = (html: string) =>
  new URL(html.match(/href="([^"]*token=[^"]*)"/)![1].replaceAll("&amp;", "&"));
const wrongCode = (code: string) => (code === "000000" ? "000001" : "000000");

const signupForm = (email: string, phone = newPhone()) => ({
  fullName: "أحمد",
  phone,
  email,
  password: PASSWORD,
  confirmPassword: PASSWORD,
});

test("a session opens its own clinic and no other site", async () => {
  const { email } = await account(a);
  const at = browser(a);
  assert.equal(await at.meStatus(), 401);
  assert.deepEqual((await at.login(email.toUpperCase())).body, { redirectTo: "/" });
  assert.equal(await at.meStatus(), 200);
  assert.equal(await at.on(b).meStatus(), 401);
  assert.equal(await at.on(null).meStatus(), 401);

  const token = at.jar.get(SESSION_COOKIE)!;
  assert.equal((await at.post("logout")).body.redirectTo, "/login");
  assert.equal(at.jar.has(SESSION_COOKIE), false);
  at.jar.set(SESSION_COOKIE, token);
  assert.equal(await at.meStatus(), 401, "a copied cookie dies with the session");
});

test("the same person at two clinics is two accounts, with nothing shared", async () => {
  const email = newEmail();
  const phone = newPhone();
  const ids = [];
  for (const clinic of [a, b]) {
    const at = browser(clinic);
    assert.equal((await at.post("register", signupForm(email, phone))).status, 200);
    const code = codeIn(await mailTo(email, ids.length + 1));
    assert.equal((await at.post("register/verify", { email, token: code })).status, 200);
    assert.equal(await at.meStatus(), 200);
    ids.push(
      (
        await prisma.user.findUniqueOrThrow({
          where: { clinicId_email: { clinicId: clinic.id, email } },
        })
      ).id
    );
  }
  assert.notEqual(ids[0], ids[1]);
  for (const id of ids) assert.equal(await prisma.clinicMember.count({ where: { userId: id } }), 1);

  // A new password at one leaves the other alone.
  const at = browser(a);
  await at.post("forgot-password", { email });
  const token = linkIn(await mailTo(email, 3)).searchParams.get("token");
  const password = "another-horse";
  assert.equal(
    (await at.post("password", { token, password, confirmPassword: password })).status,
    200
  );
  assert.equal((await browser(a).login(email)).status, 401);
  assert.equal((await browser(a).login(email, password)).status, 200);
  assert.equal((await browser(b).login(email)).status, 200);
});

test("an account elsewhere is a wrong password here, and not offered to join", async () => {
  const { id, email } = await account(a);
  const res = await browser(b).login(email);
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, (await browser(b).login(newEmail())).body);
  assert.equal(await prisma.clinicMember.count({ where: { userId: id } }), 1);
});

test("the main site signs in platform admins only; they may enter any clinic", async () => {
  const clinicAdmin = await account(a, Role.ADMIN);
  assert.equal((await browser(null).login(clinicAdmin.email)).status, 401);

  const email = newEmail();
  const { id } = await makeProfile({ isPlatformAdmin: true });
  await prisma.user.update({
    where: { id },
    data: { email, passwordHash: await hashPassword(PASSWORD) },
  });
  assert.deepEqual((await browser(null).login(email)).body, { redirectTo: "/platform" });
  const at = browser(b);
  assert.deepEqual((await at.login(email)).body, { redirectTo: "/admin" });
  assert.equal(await at.meStatus(), 200);
  assert.equal(await prisma.clinicMember.count({ where: { userId: id } }), 0);

  await prisma.profile.update({ where: { id }, data: { isPlatformAdmin: false } });
  assert.equal(await at.meStatus(), 401);
  assert.equal((await browser(null).login(email)).status, 401);
});

test("an unknown clinic address is a 404, not the main site's login", async () => {
  const res = await browser({ ...a, slug: "no-such-clinic" }).login(newEmail());
  assert.equal(res.status, 404);
});

test("sign-up: nothing exists until the right code, from the same browser", async () => {
  const email = newEmail();
  const at = browser(a);
  assert.equal((await at.post("register", signupForm(email))).status, 200);
  const code = codeIn(await mailTo(email));
  assert.equal(await prisma.user.count({ where: { email } }), 0);

  const verify = (from: ReturnType<typeof browser>, token: string) =>
    from.post("register/verify", { email, token });
  assert.equal((await verify(browser(a), code)).status, 410, "another browser");
  assert.equal((await verify(at.on(b), code)).status, 410, "another clinic");
  assert.equal((await verify(at, wrongCode(code))).status, 400);
  assert.equal((await verify(at, code)).status, 200);
  assert.equal(at.jar.has(SIGNUP_COOKIE), false);
  assert.equal((await browser(a).post("register", signupForm(email))).body.needsLogin, true);
});

test("sign-up: five guesses, even in parallel, then the right code is refused too", async () => {
  const email = newEmail();
  const at = browser(a);
  await at.post("register", signupForm(email));
  const code = codeIn(await mailTo(email));
  const guesses = await Promise.all(
    Array.from({ length: 8 }, () => at.post("register/verify", { email, token: wrongCode(code) }))
  );
  assert.equal(guesses.filter((g) => g.status === 400).length, 5);
  assert.equal((await at.post("register/verify", { email, token: code })).status, 429);
});

test("sign-up: one code a minute, and signing in carries on from another browser", async () => {
  const email = newEmail();
  const at = browser(a);
  await at.post("register", signupForm(email));
  assert.equal((await at.post("register/resend")).status, 429);
  const elsewhere = browser(a);
  assert.match((await elsewhere.login(email)).body.redirectTo, /^\/verify-otp/);
  assert.equal(inbox.filter((m) => m.to === email).length, 1);
  const token = codeIn(await mailTo(email));
  assert.equal((await elsewhere.post("register/verify", { email, token })).status, 200);
});

test("sign-up: a code that couldn't be emailed is an error, and can be retried", async () => {
  const email = newEmail();
  const at = browser(a);
  mailWorks = false;
  try {
    assert.equal((await at.post("register", signupForm(email))).status, 502);
  } finally {
    mailWorks = true;
  }
  assert.equal((await at.post("register", signupForm(email))).status, 200);
});

test("password reset: same answer for anyone, a one-time link, every session ended", async () => {
  const { email } = await account(a);
  const at = browser(a);
  await at.login(email);
  const known = await at.post("forgot-password", { email });
  const unknown = await at.post("forgot-password", { email: newEmail() });
  assert.deepEqual(known, unknown);

  const link = linkIn(await mailTo(email));
  assert.equal(link.host, `${a.slug}.${ROOT_DOMAIN}`);
  assert.equal(link.pathname, "/reset-password");
  const token = link.searchParams.get("token")!;
  const body = { token, password: "brand-new-pass", confirmPassword: "brand-new-pass" };
  assert.equal((await at.post("confirm-email", { token })).status, 410, "wrong kind of link");
  // Submitted twice at once: works once.
  const both = await Promise.all([1, 2].map(() => browser(a).post("password", body)));
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 410]);
  assert.equal(await at.meStatus(), 401);
  assert.equal((await browser(a).login(email)).status, 401);
  assert.equal((await browser(a).login(email, "brand-new-pass")).status, 200);
});

test("email change waits for the new address, and can't take a colleague's", async () => {
  const user = await account(a);
  const other = await account(a);
  const next = newEmail();
  const tokenFor = async (email: string) => {
    await sendEmailChange({ userId: user.id, newEmail: email, name: null, clinicSlug: a.slug });
    return linkIn(await mailTo(email)).searchParams.get("token");
  };
  assert.equal(
    (await browser(a).post("confirm-email", { token: await tokenFor(other.email) })).status,
    409
  );
  const token = await tokenFor(next);
  assert.equal((await browser(a).login(user.email)).status, 200);
  assert.equal((await browser(a).post("confirm-email", { token })).status, 200);
  assert.equal((await browser(a).login(user.email)).status, 401);
  assert.equal((await browser(a).login(next)).status, 200);
});

test("ten wrong passwords pause that account from that address only", async () => {
  const { email } = await account(a);
  const attacker = browser(a);
  for (let i = 0; i < 10; i++) assert.equal((await attacker.login(email, "wrong")).status, 401);
  const blocked = await attacker.login(email);
  assert.equal(blocked.status, 429);
  assert.ok(blocked.body.retryAfter > 0);
  assert.equal((await browser(a).login(email)).status, 200);
});

test("signing in from another clinic's page is refused", async () => {
  const { email } = await account(a);
  const origin = `http://${b.slug}.${ROOT_DOMAIN}`;
  const at = browser(a);
  const res = await at.post("login", { email, password: PASSWORD }, { origin });
  assert.equal(res.status, 403);
  assert.equal(at.jar.size, 0);
});

test("someone taken off the team signs back in as a patient", async () => {
  const { id, email } = await account(a, Role.ADMIN);
  const at = browser(a);
  await at.login(email);
  await prisma.clinicMember.deleteMany({ where: { userId: id } });
  assert.equal(await at.meStatus(), 403);
  assert.deepEqual((await browser(a).login(email)).body, { redirectTo: "/" });
});

test("idle sessions expire and are cleared away", async () => {
  const { id, email } = await account(a);
  const at = browser(a);
  await at.login(email);
  await prisma.userSession.updateMany({ where: { userId: id }, data: { expiresAt: new Date(0) } });
  assert.equal(await at.meStatus(), 401);
  await purgeExpiredAuth();
  assert.equal(await prisma.userSession.count({ where: { userId: id } }), 0);
});

test("an account without a password can't be signed in to", async () => {
  const email = newEmail();
  await createAccount(prisma, { clinicId: a.id, fullName: "x", email, role: Role.PATIENT });
  assert.equal((await browser(a).login(email, "null")).status, 401);
});

test("input is checked before anything else", async () => {
  const at = browser(a);
  assert.equal((await at.post("login", { email: { contains: "" }, password: "x" })).status, 400);
  const long = "ا".repeat(37); // 74 bytes: bcrypt would ignore the end.
  const form = { ...signupForm(newEmail()), password: long, confirmPassword: long };
  assert.equal((await at.post("register", form)).status, 400);
});
