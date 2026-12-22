import "#server-only";
import { AuthTokenKind, Role } from "@prisma/client";
import type { z } from "zod";
import { currentUserSelect, roleHome, type CurrentUser } from "../../lib/auth-context";
import { findAuthLink } from "../../lib/auth/links";
import { hashPassword, verifyPassword } from "../../lib/auth/password";
import { hashSecret, newCode, newToken } from "../../lib/auth/secrets";
import { clearThrottle, throttle, throttleRemaining } from "../../lib/auth/throttle";
import { clinicUrl } from "../../lib/clinic-url";
import { sendPasswordReset, sendSignupCode } from "../../lib/email/send-auth-email";
import { prisma } from "../../lib/prisma";
import type { registerSchema } from "../../lib/validations/auth";
import { AccountTakenError, accountError, createAccount, normalizeEmail } from "./accounts";

// Signing in and up, sessions and passwords. Framework-free: the API's auth
// controller adds HTTP and cookies. `clinic` is always the one whose site the
// request came to, null on the root domain, where only platform admins sign in.

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY_MS = 24 * 60 * 60_000;

/** A session ends after this long without a visit. */
const SESSION_IDLE_MS = 30 * DAY_MS;
const CODE_TTL_MS = 60 * 60_000; // The email says one hour.
const CODE_ATTEMPTS = 5;
export const RESEND_SECONDS = 60;

export type AuthClinic = { id: string; name: string; slug: string };

export type AuthFailure = {
  ok: false;
  status: 400 | 401 | 409 | 410 | 429 | 502;
  error: string;
  /** Seconds before another try makes sense. */
  retryAfter?: number;
  /** They should sign in instead. */
  needsLogin?: true;
};
/** Go to `redirectTo`, after storing whichever cookie token is given. */
export type AuthSuccess = {
  ok: true;
  redirectTo: string;
  sessionToken?: string;
  signupToken?: string;
};
export type AuthResult = AuthSuccess | AuthFailure;

const fail = (
  status: AuthFailure["status"],
  error: string,
  extra?: Pick<AuthFailure, "retryAfter" | "needsLogin">
): AuthFailure => ({ ok: false, status, error, ...extra });

const tooMany = (retryAfter: number) =>
  fail(429, `محاولات كثيرة. حاول مرة أخرى بعد ${Math.ceil(retryAfter / MINUTE)} دقيقة.`, {
    retryAfter,
  });

// ─── Sessions ─────────────────────────────────────────────────────────────────

async function openSession(userId: string): Promise<string> {
  const token = newToken();
  const now = new Date();
  await prisma.$transaction([
    prisma.userSession.create({
      data: {
        userId,
        tokenHash: hashSecret(token),
        expiresAt: new Date(now.getTime() + SESSION_IDLE_MS),
      },
    }),
    prisma.user.update({ where: { id: userId }, data: { lastSignInAt: now } }),
  ]);
  return token;
}

/**
 * Who this session belongs to, on the site of clinic `slug` (null: root domain).
 * A clinic's session is worthless on any other site; a platform admin's works on
 * every site they signed in to.
 */
export async function resolveSession(
  token: string | undefined,
  slug: string | null
): Promise<CurrentUser | null> {
  if (!token) return null;
  const now = new Date();
  const session = await prisma.userSession.findUnique({
    where: { tokenHash: hashSecret(token) },
    select: {
      id: true,
      lastUsedAt: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          email: true,
          clinicId: true,
          clinic: { select: { slug: true } },
          profile: { select: currentUserSelect },
        },
      },
    },
  });
  const user = session?.user;
  if (!user?.profile || session!.expiresAt <= now) return null;
  const belongsHere = user.clinicId ? user.clinic?.slug === slug : user.profile.isPlatformAdmin;
  if (!belongsHere) return null;

  if (now.getTime() - session!.lastUsedAt.getTime() > DAY_MS) {
    await prisma.userSession.updateMany({
      where: { id: session!.id },
      data: { lastUsedAt: now, expiresAt: new Date(now.getTime() + SESSION_IDLE_MS) },
    });
  }
  return { id: user.id, email: user.email ?? "", profile: user.profile };
}

export async function signOut(token: string | undefined): Promise<void> {
  if (token) await prisma.userSession.deleteMany({ where: { tokenHash: hashSecret(token) } });
}

// ─── Sign in ──────────────────────────────────────────────────────────────────

export async function signIn(args: {
  clinic: AuthClinic | null;
  email: string;
  password: string;
  ip: string;
}): Promise<AuthResult> {
  const { clinic, password, ip } = args;
  const email = normalizeEmail(args.email);
  const account = `login:${clinic?.id ?? "platform"}:${email}`;
  // Per account from one address, then per account from anywhere, then per
  // address. The middle one is higher so a stranger can't easily lock someone out.
  for (const [key, limit] of [
    [`${account}:${ip}`, 10],
    [account, 50],
    [`login-ip:${ip}`, 200],
  ] as const) {
    const wait = await throttle(key, limit, 15 * MINUTE);
    if (wait) return tooMany(wait);
  }

  const userId = await checkPassword(clinic, email, password);
  if (!userId) {
    const resumed = clinic && (await resumeSignup(clinic, email, password));
    return resumed || fail(401, "البريد الإلكتروني أو كلمة المرور غير صحيحة.");
  }
  await Promise.all([clearThrottle(`${account}:${ip}`), clearThrottle(account)]);

  let redirectTo = "/platform";
  if (clinic) {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { clinicId: true },
    });
    let role: Role = Role.ADMIN; // A platform admin manages every clinic.
    if (user.clinicId) {
      // Someone taken off the team keeps their account, and comes back as a patient.
      const member = await prisma.clinicMember.upsert({
        where: { userId_clinicId: { userId, clinicId: clinic.id } },
        update: {},
        create: { userId, clinicId: clinic.id, role: Role.PATIENT },
        select: { role: true },
      });
      role = member.role;
    }
    redirectTo = roleHome(role);
  }
  return { ok: true, redirectTo, sessionToken: await openSession(userId) };
}

/** The clinic's own account first, then a platform admin's, who may enter any clinic. */
async function checkPassword(
  clinic: AuthClinic | null,
  email: string,
  password: string
): Promise<string | null> {
  const users = await prisma.user.findMany({
    where: {
      email,
      OR: [
        ...(clinic ? [{ clinicId: clinic.id }] : []),
        { clinicId: null, profile: { isPlatformAdmin: true } },
      ],
    },
    orderBy: { clinicId: { sort: "asc", nulls: "last" } },
    select: { id: true, passwordHash: true },
  });
  if (users.length === 0) await verifyPassword(password, null);
  for (const user of users) {
    if (await verifyPassword(password, user.passwordHash)) return user.id;
  }
  return null;
}

// ─── Sign up ──────────────────────────────────────────────────────────────────

const signupKey = (clinicId: string, email: string) =>
  `signup-code:${clinicId}:${normalizeEmail(email)}`;

/** Seconds before another code may be emailed to this address. */
export const signupCodeCooldown = (clinicId: string, email: string) =>
  throttleRemaining(signupKey(clinicId, email));

const verifyPage = (email: string) => `/verify-otp?email=${encodeURIComponent(email)}`;

const waitForCode = (retryAfter: number) =>
  fail(429, `يمكنك طلب رمز جديد بعد ${retryAfter} ثانية.`, { retryAfter });

/** Emails a fresh code for this sign-up, at most once a minute per address. */
async function sendCode(
  clinic: AuthClinic,
  signup: { id: string; email: string; fullName: string }
): Promise<AuthFailure | null> {
  const key = signupKey(clinic.id, signup.email);
  const wait = await throttle(key, 1, RESEND_SECONDS);
  if (wait) return waitForCode(wait);
  const code = newCode();
  await prisma.pendingSignup.update({
    where: { id: signup.id },
    data: {
      codeHash: hashSecret(`${signup.id}:${code}`),
      attempts: 0,
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
    },
  });
  const sent = await sendSignupCode({
    email: signup.email,
    name: signup.fullName,
    clinicName: clinic.name,
    code,
  });
  if (sent.ok) return null;
  await clearThrottle(key);
  return fail(502, "تعذّر إرسال رمز التحقق إلى بريدك. حاول مرة أخرى.");
}

/**
 * Step 1: keep the sign-up aside and email a code. Nothing exists at the clinic
 * until step 2. `signupToken` is this browser's cookie, when it already started.
 */
export async function startSignup(args: {
  clinic: AuthClinic;
  input: z.output<typeof registerSchema>;
  signupToken?: string;
  ip: string;
}): Promise<AuthResult> {
  const { clinic, input, ip } = args;
  const email = normalizeEmail(input.email);
  const wait = await throttle(`signup-ip:${ip}`, 30, HOUR);
  if (wait) return tooMany(wait);

  const taken = await prisma.user.findFirst({
    where: { clinicId: clinic.id, OR: [{ email }, { profile: { phone: input.phone } }] },
    select: { email: true },
  });
  if (taken?.email === email) {
    return fail(409, "لديك حساب بالفعل في هذه العيادة. سجّل الدخول.", { needsLogin: true });
  }
  if (taken) {
    return fail(
      409,
      "رقم الجوال مسجّل بحساب آخر في العيادة. استخدم رقماً مختلفاً أو سجّل الدخول بحسابك."
    );
  }

  const details = {
    email,
    fullName: input.fullName,
    phone: input.phone,
    passwordHash: await hashPassword(input.password),
  };
  // Submitting the form again: keep the code already in their inbox.
  const current = await findSignup(clinic, args.signupToken);
  if (current?.email === email && (await signupCodeCooldown(clinic.id, email)) > 0) {
    await prisma.pendingSignup.update({ where: { id: current.id }, data: details });
    return { ok: true, redirectTo: verifyPage(email) };
  }

  const signupToken = newToken();
  const signup = await prisma.pendingSignup.create({
    data: {
      ...details,
      clinicId: clinic.id,
      tokenHash: hashSecret(signupToken),
      codeHash: "", // Set when the code is sent.
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
    },
  });
  const failed = await sendCode(clinic, signup);
  if (failed) {
    await prisma.pendingSignup.delete({ where: { id: signup.id } });
    return failed;
  }
  return { ok: true, redirectTo: verifyPage(email), signupToken };
}

async function findSignup(clinic: AuthClinic, token: string | undefined) {
  if (!token) return null;
  return prisma.pendingSignup.findFirst({
    where: { tokenHash: hashSecret(token), clinicId: clinic.id, expiresAt: { gt: new Date() } },
  });
}

/** Signing in before entering the code: carry on from this browser. */
async function resumeSignup(
  clinic: AuthClinic,
  email: string,
  password: string
): Promise<AuthResult | null> {
  const signups = await prisma.pendingSignup.findMany({
    where: { clinicId: clinic.id, email, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    take: 3,
  });
  for (const signup of signups) {
    if (!(await verifyPassword(password, signup.passwordHash))) continue;
    const signupToken = newToken();
    await prisma.pendingSignup.update({
      where: { id: signup.id },
      data: { tokenHash: hashSecret(signupToken) },
    });
    // Within the minute the last code is still good, so don't send another.
    const failed = await sendCode(clinic, signup);
    if (failed && failed.status !== 429) return failed;
    return { ok: true, redirectTo: verifyPage(email), signupToken };
  }
  return null;
}

const signupExpired = () => fail(410, "انتهت صلاحية الجلسة. أعد التسجيل من جديد.");

export async function resendSignupCode(args: {
  clinic: AuthClinic;
  signupToken?: string;
}): Promise<{ ok: true; retryAfter: number } | AuthFailure> {
  const signup = await findSignup(args.clinic, args.signupToken);
  if (!signup) return signupExpired();
  return (await sendCode(args.clinic, signup)) ?? { ok: true, retryAfter: RESEND_SECONDS };
}

/** Step 2: the right code, from the same browser, creates the account. */
export async function verifySignup(args: {
  clinic: AuthClinic;
  code: string;
  signupToken?: string;
}): Promise<AuthResult> {
  const { clinic } = args;
  const signup = await findSignup(clinic, args.signupToken);
  if (!signup) return signupExpired();

  // Counted before comparing, so parallel guesses can't exceed the limit.
  const { count } = await prisma.pendingSignup.updateMany({
    where: { id: signup.id, attempts: { lt: CODE_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (count === 0) return fail(429, "محاولات كثيرة. اطلب رمزاً جديداً.");
  if (hashSecret(`${signup.id}:${args.code}`) !== signup.codeHash) {
    return fail(400, "الرمز غير صحيح أو منتهت صلاحيته.");
  }

  try {
    const userId = await prisma.$transaction(async (tx) => {
      await tx.pendingSignup.delete({ where: { id: signup.id } });
      return createAccount(tx, {
        clinicId: clinic.id,
        fullName: signup.fullName,
        email: signup.email,
        phone: signup.phone,
        passwordHash: signup.passwordHash,
        role: Role.PATIENT,
      });
    });
    return {
      ok: true,
      redirectTo: roleHome(Role.PATIENT),
      sessionToken: await openSession(userId),
    };
  } catch (e) {
    if (e instanceof AccountTakenError) return fail(409, e.message);
    throw e;
  }
}

// ─── Passwords and email ──────────────────────────────────────────────────────

/** Emails a reset link if this site has such an account. Says nothing either way:
 *  the caller must answer the same whatever happens. */
export async function requestPasswordReset(args: {
  clinic: AuthClinic | null;
  email: string;
  ip: string;
}): Promise<void> {
  const { clinic, ip } = args;
  const email = normalizeEmail(args.email);
  if (await throttle(`reset-ip:${ip}`, 30, HOUR)) return;
  if (await throttle(`reset:${clinic?.id ?? "platform"}:${email}`, 1, RESEND_SECONDS)) return;

  const user = await prisma.user.findFirst({
    where: clinic
      ? { clinicId: clinic.id, email }
      : { clinicId: null, email, profile: { isPlatformAdmin: true } },
    select: { id: true, profile: { select: { fullName: true } } },
  });
  if (!user) return;
  await sendPasswordReset({
    userId: user.id,
    email,
    name: user.profile?.fullName || null,
    clinicSlug: clinic?.slug,
  });
}

const badLink = () => fail(410, "انتهت صلاحية الرابط. اطلب رابطاً جديداً وحاول مرة أخرى.");

/** Sets the password from an emailed link, and signs the account out everywhere. */
export async function setPassword(args: { token: string; password: string }): Promise<AuthResult> {
  const link = await findAuthLink(args.token, AuthTokenKind.PASSWORD);
  if (!link) return badLink();
  const passwordHash = await hashPassword(args.password);

  const used = await prisma.$transaction(async (tx) => {
    // Claims the link, so it works once even if submitted twice at the same time.
    const { count } = await tx.authToken.deleteMany({ where: { id: link.id } });
    if (count === 0) return false;
    await tx.authToken.deleteMany({
      where: { userId: link.userId, kind: AuthTokenKind.PASSWORD },
    });
    await tx.userSession.deleteMany({ where: { userId: link.userId } });
    await tx.user.update({
      where: { id: link.userId },
      data: { passwordHash, emailConfirmedAt: new Date() },
    });
    return true;
  });
  if (!used) return badLink();
  // Absolute: an invite may open on the root domain while the clinic's is set up.
  const slug = link.user.clinic?.slug;
  return { ok: true, redirectTo: slug ? clinicUrl(slug, "/login") : "/login" };
}

/** Applies a new login email from the link sent to it. */
export async function confirmEmailChange(token: string): Promise<AuthResult> {
  const link = await findAuthLink(token, AuthTokenKind.EMAIL_CHANGE);
  if (!link?.newEmail) return badLink();
  const email = link.newEmail;
  try {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: link.userId },
        data: { email, emailConfirmedAt: new Date() },
      }),
      // Links sent to the old address must not work any more.
      prisma.authToken.deleteMany({ where: { userId: link.userId } }),
    ]);
  } catch (e) {
    const error = accountError(e);
    if (error instanceof AccountTakenError) return fail(409, error.message);
    throw error;
  }
  return { ok: true, redirectTo: "/" };
}

/** Clears out what has expired. Nothing depends on it; it keeps the tables small. */
export async function purgeExpiredAuth(): Promise<void> {
  const now = new Date();
  await prisma.$transaction([
    prisma.userSession.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.authToken.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.pendingSignup.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.authThrottle.deleteMany({ where: { resetAt: { lt: now } } }),
  ]);
}
