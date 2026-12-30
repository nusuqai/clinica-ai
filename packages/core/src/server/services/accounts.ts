import "#server-only";
import { Prisma, type Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";

// The only place that creates or removes a login. An account belongs to ONE
// clinic: the same person at another clinic is another account, and neither side
// can tell the other exists. So every lookup by email or phone names the clinic.

type Db = Prisma.TransactionClient;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Another account of the same clinic already has this email or phone. */
export class AccountTakenError extends Error {
  constructor(readonly field: "email" | "phone") {
    super(
      field === "email"
        ? "هذا البريد الإلكتروني مسجّل بحساب آخر في العيادة."
        : "رقم الهاتف مسجّل بحساب آخر في العيادة."
    );
  }
}

/** Turns the database's "already exists" into an AccountTakenError. */
export function accountError(e: unknown): unknown {
  if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== "P2002") return e;
  // Names the constraint: users_clinicId_email_key, profiles_clinicId_phone_key.
  const { driverAdapterError } = (e.meta ?? {}) as { driverAdapterError?: { cause?: object } };
  const constraint = JSON.stringify(driverAdapterError?.cause ?? "");
  if (constraint.includes("_email_key")) return new AccountTakenError("email");
  if (constraint.includes("_phone_key")) return new AccountTakenError("phone");
  return e;
}

/**
 * Creates a person's account at a clinic (login, profile and, with `role`, the
 * membership) in one go. Without a password they can't sign in until they set one
 * from an emailed link. Pass a transaction to create more alongside it.
 */
export async function createAccount(
  db: Db,
  args: {
    clinicId: string;
    fullName: string;
    email?: string | null;
    phone?: string | null;
    passwordHash?: string | null;
    role?: Role;
  }
): Promise<string> {
  const { clinicId, fullName, role } = args;
  const email = args.email ? normalizeEmail(args.email) : null;
  try {
    const user = await db.user.create({
      data: {
        clinicId,
        email,
        emailConfirmedAt: email ? new Date() : null,
        passwordHash: args.passwordHash ?? null,
        profile: {
          create: {
            clinicId,
            fullName,
            phone: args.phone || null,
            ...(role && { clinicMemberships: { create: { clinicId, role } } }),
          },
        },
      },
      select: { id: true },
    });
    return user.id;
  } catch (e) {
    throw accountError(e);
  }
}

/** Removes the login with its profile and membership. */
export async function deleteAccount(userId: string): Promise<void> {
  await prisma.user.deleteMany({ where: { id: userId } });
}

/** This clinic's account with this email. */
export function findAccountByEmail(clinicId: string, email: string) {
  return prisma.user.findUnique({
    where: { clinicId_email: { clinicId, email: normalizeEmail(email) } },
    select: { id: true, passwordHash: true },
  });
}

/** Login emails by user id; "" for an account without one. */
export async function emailsByIds(ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, email: true },
  });
  return new Map(users.map((u) => [u.id, u.email ?? ""]));
}

/** Email, and whether they ever signed in: how a pending invite is told from an
 *  active member. */
export async function accountsByIds(
  ids: string[]
): Promise<Map<string, { email: string; hasSignedIn: boolean }>> {
  if (ids.length === 0) return new Map();
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, email: true, lastSignInAt: true },
  });
  return new Map(
    users.map((u) => [u.id, { email: u.email ?? "", hasSignedIn: u.lastSignInAt !== null }])
  );
}

/** The default audience for internal platform alerts (PLATFORM_ALERT_EMAIL
 *  overrides it). */
export async function platformAdminEmails(): Promise<string[]> {
  const users = await prisma.user.findMany({
    where: { email: { not: null }, profile: { isPlatformAdmin: true } },
    select: { email: true },
  });
  return users.flatMap((u) => u.email ?? []);
}
