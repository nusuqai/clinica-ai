import "#server-only";
import { Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { isValidPhone, normalizePhone } from "../../lib/phone";
import { sendAccountInvite } from "../../lib/email/send-auth-email";
import {
  AccountTakenError,
  accountError,
  createAccount,
  findAccountByEmail,
  normalizeEmail,
} from "./accounts";

// Patients known by phone (WhatsApp, or added by the team). They get an account
// with no email or password: enough to book, but it can't sign in to the website
// until it is claimed, with a real email and a password they set from its link.
// A phone number identifies a person within one clinic only.

/**
 * The clinic's account for a phone number, created if it is new here, and always a
 * member (PATIENT unless they already are something else). Two messages arriving at
 * once end up with the same account.
 */
export async function getOrCreatePatientByPhone(args: {
  clinicId: string;
  phone: string;
  name: string;
}): Promise<{ profileId: string; created: boolean }> {
  const { clinicId } = args;
  const phone = normalizePhone(args.phone);
  const existing = await findPatientByPhone(clinicId, phone);
  if (existing) return existing;
  try {
    const profileId = await createAccount(prisma, {
      clinicId,
      phone,
      fullName: args.name?.trim() || "",
      role: Role.PATIENT,
    });
    return { profileId, created: true };
  } catch (e) {
    // Another message from the same number got there first.
    const winner = e instanceof AccountTakenError && (await findPatientByPhone(clinicId, phone));
    if (winner) return winner;
    throw e;
  }
}

async function findPatientByPhone(clinicId: string, phone: string) {
  const profile = await prisma.profile.findUnique({
    where: { clinicId_phone: { clinicId, phone } },
    select: { id: true },
  });
  if (!profile) return null;
  await prisma.clinicMember.upsert({
    where: { userId_clinicId: { userId: profile.id, clinicId } },
    update: {},
    create: { userId: profile.id, clinicId, role: Role.PATIENT },
  });
  return { profileId: profile.id, created: false };
}

/**
 * Gives an account that never had a password its login email, and emails a link to
 * set one. The address counts as theirs only through that link: without it there is
 * still no password to sign in with. Same account, so their history stays with them.
 */
export async function attachLoginEmail(args: {
  profileId: string;
  email: string;
  clinicId: string;
}): Promise<{ ok: true; invited: boolean } | { ok: false; error: string }> {
  const email = normalizeEmail(args.email);
  // Never touches an account someone already signs in with: that would hand it over.
  const { count } = await prisma.user
    .updateMany({
      where: { id: args.profileId, clinicId: args.clinicId, passwordHash: null },
      data: { email },
    })
    .catch((e) => {
      if (accountError(e) instanceof AccountTakenError) return { count: -1 };
      throw e;
    });
  if (count < 0) return { ok: false, error: "هذا البريد الإلكتروني مستخدم بحساب آخر." };
  if (count === 0) return { ok: false, error: "لهذا الحساب بيانات دخول بالفعل." };

  const [clinic, profile] = await Promise.all([
    prisma.clinic.findUnique({ where: { id: args.clinicId }, select: { name: true, slug: true } }),
    prisma.profile.findUnique({ where: { id: args.profileId }, select: { fullName: true } }),
  ]);
  try {
    const sent = await sendAccountInvite({
      userId: args.profileId,
      email,
      name: profile?.fullName || null,
      clinicName: clinic?.name ?? "",
      clinicSlug: clinic?.slug,
    });
    return { ok: true, invited: sent.ok };
  } catch {
    return { ok: true, invited: false };
  }
}

export type CreateClinicPatientResult =
  | {
      ok: true;
      profileId: string;
      created: boolean;
      invited: boolean;
      /** The patient was saved but the email could not be attached. */
      emailError?: string;
    }
  | { ok: false; error: string; existingPatientId?: string };

/**
 * The clinic team adds a patient by hand (dashboard or team assistant). Phone is
 * the identity — only name + phone are required, exactly like the account the
 * WhatsApp agent creates. An optional email turns on website login
 * (set-password link). Another clinic
 * knowing the same number makes no difference: it is a new patient here.
 */
export async function createClinicPatient(args: {
  clinicId: string;
  fullName: string;
  phone: string;
  email?: string | null;
}): Promise<CreateClinicPatientResult> {
  const fullName = args.fullName.trim();
  const phone = normalizePhone(args.phone);
  const email = args.email?.trim().toLowerCase() || null;
  if (!fullName) return { ok: false, error: "اسم المريض مطلوب" };
  if (!isValidPhone(phone)) return { ok: false, error: "رقم الهاتف غير صالح" };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { ok: false, error: "البريد الإلكتروني غير صالح" };

  const existing = await prisma.profile.findUnique({
    where: { clinicId_phone: { clinicId: args.clinicId, phone } },
    select: {
      id: true,
      user: { select: { passwordHash: true } },
      clinicMemberships: { where: { clinicId: args.clinicId }, select: { role: true } },
    },
  });
  const membership = existing?.clinicMemberships[0];
  if (membership?.role === Role.PATIENT) {
    return {
      ok: false,
      error: "هذا الرقم مسجّل بالفعل لمريض في العيادة",
      existingPatientId: existing!.id,
    };
  }
  if (membership) return { ok: false, error: "هذا الرقم مسجّل لعضو في فريق العيادة" };

  if (email) {
    const clash = await findAccountByEmail(args.clinicId, email);
    if (clash && clash.id !== existing?.id)
      return { ok: false, error: "هذا البريد الإلكتروني مستخدم بحساب آخر" };
  }

  let res: { profileId: string; created: boolean };
  try {
    res = await getOrCreatePatientByPhone({ clinicId: args.clinicId, phone, name: fullName });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "تعذّر إنشاء حساب المريض" };
  }

  // Only an account without a login gets the email; a claimed one keeps its own.
  let invited = false;
  let emailError: string | undefined;
  if (email && !existing?.user.passwordHash) {
    const att = await attachLoginEmail({
      profileId: res.profileId,
      email,
      clinicId: args.clinicId,
    });
    if (att.ok) invited = att.invited;
    else emailError = att.error;
  }
  return { ok: true, profileId: res.profileId, created: res.created, invited, emailError };
}
