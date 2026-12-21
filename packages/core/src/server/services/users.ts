import "#server-only";
import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { createAdminClient } from "../../lib/supabase/admin";
import { findAuthUserIdByEmail, authEmailsByIds } from "../../lib/supabase/auth-users";
import { paginate, mapPage, type PageRequest, type Paginated } from "../../lib/pagination";
import { attachLoginEmail, isSyntheticEmail } from "./patients";
import { sendEmailChange } from "../../lib/email/send-auth-email";
import { normalizePhone, isValidPhone } from "../../lib/phone";
import { ok, err, type Result } from "./_result";
import { personSearch } from "./_search";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: Date;
}

export interface ClinicUserDetail {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: Date;
  appointmentCount: number;
  /** False while the login email is still a WhatsApp placeholder (@wa.local). */
  claimed: boolean;
}

// ─── Queries ──────────────────────────────────────────────────────────────────

/**
 * One page of a clinic's members with their per-clinic role, newest first.
 * `query` matches name or phone. Emails come from auth.users for just this page
 * (blank while the account is an unclaimed WhatsApp placeholder).
 */
export async function listUsers(
  clinicId: string,
  filters: { query?: string; role?: Role },
  req: PageRequest
): Promise<Paginated<AdminUser>> {
  const user = personSearch(filters.query);
  const role = filters.role && filters.role in Role ? filters.role : undefined;
  const where: Prisma.ClinicMemberWhereInput = {
    clinicId,
    ...(role && { role }),
    ...(user && { user }),
  };
  const page = await paginate(
    req,
    (args) =>
      prisma.clinicMember.findMany({
        where,
        select: {
          role: true,
          createdAt: true,
          user: { select: { id: true, fullName: true, phone: true } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...args,
      }),
    () => prisma.clinicMember.count({ where })
  );
  const emailMap = await authEmailsByIds(page.items.map((m) => m.user.id));
  return mapPage(page, (m) => ({
    id: m.user.id,
    fullName: m.user.fullName,
    phone: m.user.phone,
    role: m.role,
    createdAt: m.createdAt,
    // Unclaimed WhatsApp accounts carry a placeholder login — not an email to show.
    email: isSyntheticEmail(emailMap.get(m.user.id)) ? "" : (emailMap.get(m.user.id) ?? ""),
  }));
}

/**
 * One clinic member's full detail for the admin user page. Returns null if the
 * user isn't a member of this clinic (keeps the page tenant-scoped). Email comes
 * from a single targeted `getUserById`, not a listUsers scan.
 */
export async function getClinicUser(
  userId: string,
  clinicId: string
): Promise<ClinicUserDetail | null> {
  const member = await prisma.clinicMember.findUnique({
    where: { userId_clinicId: { userId, clinicId } },
    select: {
      role: true,
      createdAt: true,
      user: { select: { id: true, fullName: true, phone: true } },
    },
  });
  if (!member) return null;

  const [{ data: authUser }, appointmentCount] = await Promise.all([
    createAdminClient().auth.admin.getUserById(userId),
    prisma.appointment.count({ where: { patientId: userId, clinicId } }),
  ]);
  const email = authUser?.user?.email ?? "";

  return {
    id: member.user.id,
    fullName: member.user.fullName,
    phone: member.user.phone,
    role: member.role,
    createdAt: member.createdAt,
    email,
    appointmentCount,
    claimed: !isSyntheticEmail(email),
  };
}

/** True if the user is a PATIENT member of the clinic. */
export async function isClinicPatient(userId: string, clinicId: string): Promise<boolean> {
  const member = await prisma.clinicMember.findUnique({
    where: { userId_clinicId: { userId, clinicId } },
    select: { role: true },
  });
  return member?.role === "PATIENT";
}

// ─── Mutations ────────────────────────────────────────────────────────────────

/** Edit a member's Profile (name/phone). Scoped: the user must be a member here. */
export async function updatePatientProfile(
  userId: string,
  clinicId: string,
  input: { fullName?: string; phone?: string | null }
): Promise<Result<void>> {
  // PATIENT members only: this is reachable with the "patients" permission, and
  // must never become a way to edit a colleague's (or an admin's) account.
  const member = await prisma.clinicMember.findFirst({
    where: { userId, clinicId, role: Role.PATIENT },
    select: { userId: true },
  });
  if (!member) return err("المريض غير موجود في هذه العيادة");

  const data: { fullName?: string; phone?: string | null } = {};
  if (input.fullName !== undefined) {
    const name = input.fullName.trim();
    if (!name) return err("الاسم مطلوب");
    data.fullName = name;
  }
  if (input.phone !== undefined) {
    if (input.phone === null || input.phone === "") {
      data.phone = null;
    } else {
      const phone = normalizePhone(input.phone);
      if (!isValidPhone(phone)) return err("رقم الهاتف غير صالح");
      data.phone = phone;
    }
  }

  try {
    await prisma.profile.update({ where: { id: userId }, data });
    return ok(undefined);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return err("رقم الهاتف مستخدم من قبل مريض آخر");
    }
    return err(e instanceof Error ? e.message : "فشل تحديث بيانات المستخدم");
  }
}

/**
 * Change a member's login email — sends a VERIFICATION link to the new address;
 * the change only applies once they click it (via /auth/confirm, email_change).
 */
export async function changePatientEmail(
  userId: string,
  clinicId: string,
  newEmailRaw: string
): Promise<Result<{ invited: boolean }>> {
  // PATIENT members only — changing a login email is an account takeover vector
  // if it could ever be pointed at a team member (see updatePatientProfile).
  const member = await prisma.clinicMember.findFirst({
    where: { userId, clinicId, role: Role.PATIENT },
    select: { user: { select: { fullName: true } }, clinic: { select: { slug: true } } },
  });
  if (!member) return err("المريض غير موجود في هذه العيادة");

  const newEmail = newEmailRaw.trim().toLowerCase();
  if (!newEmail) return err("البريد الإلكتروني مطلوب");

  const admin = createAdminClient();
  const { data: authUser } = await admin.auth.admin.getUserById(userId);
  const currentEmail = authUser?.user?.email ?? "";
  if (currentEmail.toLowerCase() === newEmail) {
    return err("هذا هو البريد الحالي بالفعل");
  }

  const clash = await findAuthUserIdByEmail(newEmail);
  if (clash && clash !== userId) {
    return err("هذا البريد مستخدم بحساب آخر");
  }

  // Never-claimed account (WhatsApp / added by the team): there is no real old
  // address and no password yet, so the email_change link would leave it unable
  // to log in. Set the email directly and send a set-password link instead.
  if (isSyntheticEmail(currentEmail)) {
    const res = await attachLoginEmail({ profileId: userId, email: newEmail, clinicId });
    if (!res.ok) return err(res.error);
    if (!res.invited) return err("تم حفظ البريد لكن تعذّر إرسال رابط تعيين كلمة المرور");
    return ok({ invited: true });
  }

  try {
    await sendEmailChange({
      currentEmail,
      newEmail,
      name: member.user.fullName,
      // The patient confirms on their own clinic's host.
      clinicSlug: member.clinic.slug,
    });
    return ok({ invited: false });
  } catch (e) {
    return err(e instanceof Error ? e.message : "تعذّر إرسال رابط التأكيد");
  }
}

export async function updateUserRole(
  userId: string,
  clinicId: string,
  role: Role
): Promise<Result<void>> {
  try {
    await prisma.clinicMember.upsert({
      where: { userId_clinicId: { userId, clinicId } },
      // Leaving STAFF drops the custom role with it.
      update: { role, clinicRoleId: null },
      create: { userId, clinicId, role },
    });
    return ok(undefined);
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل تحديث دور المستخدم");
  }
}

export async function deleteUser(userId: string): Promise<Result<void>> {
  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) return err(error.message);
    return ok(undefined);
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل حذف المستخدم");
  }
}
