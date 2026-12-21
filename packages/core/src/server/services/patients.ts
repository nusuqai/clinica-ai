import "#server-only";
import { Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { createAdminClient } from "../../lib/supabase/admin";
import { findAuthUserIdByEmail } from "../../lib/supabase/auth-users";
import { isValidPhone, normalizePhone } from "../../lib/phone";
import { sendAccountInvite } from "../../lib/email/send-auth-email";

// Anonymous WhatsApp patients. A Profile cannot exist without a Supabase auth
// user (profiles.id → auth.users.id), so we provision a REAL but incomplete auth
// user: a synthetic email + a random password nobody knows. It backs the Profile
// so the contact can book over WhatsApp, but it can't be logged into on the
// website until "claimed" (real email + a password the user sets — see the
// claim_web_login agent tool). Keyed by phone, which is globally unique on Profile.

/** Placeholder login email for a not-yet-claimed WhatsApp account. */
export function syntheticEmail(phone: string): string {
  return `wa-${phone}@wa.local`;
}

/** True for a login email that is still an unclaimed WhatsApp placeholder. */
export function isSyntheticEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().endsWith("@wa.local");
}

// The auth DB trigger normally creates the Profile from user_metadata; this is
// the fallback for trigger lag (mirrors ensureProfile in server/actions/auth.ts).
async function ensureProfile(userId: string, fullName: string, phone: string) {
  let profile = await prisma.profile.findUnique({ where: { id: userId } });
  if (!profile) {
    await new Promise((r) => setTimeout(r, 500));
    profile = await prisma.profile.findUnique({ where: { id: userId } });
  }
  if (!profile) {
    await prisma.profile.create({ data: { id: userId, fullName, phone } });
  }
}

/**
 * Resolve the Profile for a WhatsApp number, creating an anonymous account if the
 * number is brand-new, and ensure a PATIENT membership in the clinic. Idempotent:
 * concurrent messages for one phone converge on a single Profile (the unique
 * synthetic email + unique Profile.phone serialize the create; we refetch on race).
 */
export async function getOrCreatePatientByPhone(args: {
  clinicId: string;
  phone: string;
  name: string;
}): Promise<{ profileId: string; created: boolean }> {
  const phone = normalizePhone(args.phone);
  const name = args.name?.trim() || "";

  const existing = await prisma.profile.findUnique({
    where: { phone },
    select: { id: true },
  });
  if (existing) {
    await prisma.clinicMember.upsert({
      where: { userId_clinicId: { userId: existing.id, clinicId: args.clinicId } },
      update: {},
      create: { userId: existing.id, clinicId: args.clinicId, role: Role.PATIENT },
    });
    return { profileId: existing.id, created: false };
  }

  const admin = createAdminClient();
  const email = syntheticEmail(phone);
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: globalThis.crypto.randomUUID(),
    email_confirm: true,
    user_metadata: { full_name: name, phone },
  });

  let userId = data?.user?.id;
  if (error || !userId) {
    // Most likely a concurrent create for the same phone — the auth user (or its
    // trigger-made Profile) already exists. Recover the id rather than fail.
    const again = await prisma.profile.findUnique({ where: { phone }, select: { id: true } });
    userId = again?.id ?? (await findAuthUserIdByEmail(email)) ?? undefined;
    if (!userId) throw new Error(error?.message ?? "تعذّر إنشاء حساب المريض");
  }

  await ensureProfile(userId, name, phone);
  await prisma.clinicMember.upsert({
    where: { userId_clinicId: { userId, clinicId: args.clinicId } },
    update: {},
    create: { userId, clinicId: args.clinicId, role: Role.PATIENT },
  });
  return { profileId: userId, created: true };
}

/**
 * Give a not-yet-claimed account (synthetic WhatsApp email) its real login email
 * and email a set-password link. The email is set CONFIRMED directly — there is
 * no real old address to confirm from, and Supabase's email_change flow would
 * leave such an account half-changed (no password, and with "Secure email
 * change" on, stuck waiting for the placeholder address). Ownership of the new
 * address is still proven: the password can only be set from the emailed link.
 * Same account id, so appointments/history stay linked.
 */
export async function attachLoginEmail(args: {
  profileId: string;
  email: string;
  clinicId: string;
}): Promise<{ ok: true; invited: boolean } | { ok: false; error: string }> {
  const email = args.email.trim().toLowerCase();
  const clash = await findAuthUserIdByEmail(email);
  if (clash && clash !== args.profileId) {
    return { ok: false, error: "هذا البريد الإلكتروني مستخدم بحساب آخر." };
  }

  const { error } = await createAdminClient().auth.admin.updateUserById(args.profileId, {
    email,
    email_confirm: true,
  });
  if (error) return { ok: false, error: "تعذّر ربط البريد بالحساب. تأكّد من صحة البريد." };

  const [clinic, profile] = await Promise.all([
    prisma.clinic.findUnique({ where: { id: args.clinicId }, select: { name: true, slug: true } }),
    prisma.profile.findUnique({ where: { id: args.profileId }, select: { fullName: true } }),
  ]);
  try {
    const sent = await sendAccountInvite({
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
 * (set-password link). A number already registered on
 * the platform (another clinic) is linked to this clinic instead of duplicated,
 * and its account details are left untouched.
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
    where: { phone },
    select: {
      id: true,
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
    const clash = await findAuthUserIdByEmail(email);
    if (clash && clash !== existing?.id)
      return { ok: false, error: "هذا البريد الإلكتروني مستخدم بحساب آخر" };
  }

  let res: { profileId: string; created: boolean };
  try {
    res = await getOrCreatePatientByPhone({ clinicId: args.clinicId, phone, name: fullName });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "تعذّر إنشاء حساب المريض" };
  }

  // Only a still-unclaimed account gets the email; a real account keeps its own.
  let invited = false;
  let emailError: string | undefined;
  if (email) {
    const { data } = await createAdminClient().auth.admin.getUserById(res.profileId);
    if (isSyntheticEmail(data?.user?.email)) {
      const att = await attachLoginEmail({
        profileId: res.profileId,
        email,
        clinicId: args.clinicId,
      });
      if (att.ok) invited = att.invited;
      else emailError = att.error;
    }
  }
  return { ok: true, profileId: res.profileId, created: res.created, invited, emailError };
}
