import "#server-only";
import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import {
  paginate,
  mapPage,
  pageRequest,
  type PageRequest,
  type Paginated,
} from "../../lib/pagination";
import { deleteAccount, emailsByIds, findAccountByEmail, normalizeEmail } from "./accounts";
import { attachLoginEmail } from "./patients";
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
  /** False until they have a login email (WhatsApp / walk-in patients). */
  claimed: boolean;
}

// ─── Queries ──────────────────────────────────────────────────────────────────

/**
 * One page of a clinic's members with their per-clinic role, newest first.
 * `query` matches name or phone. The email is blank until they have a login.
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
  const emailMap = await emailsByIds(page.items.map((m) => m.user.id));
  return mapPage(page, (m) => ({
    id: m.user.id,
    fullName: m.user.fullName,
    phone: m.user.phone,
    role: m.role,
    createdAt: m.createdAt,
    email: emailMap.get(m.user.id) ?? "",
  }));
}

/** The patient picker of a booking: the first few matches by name or phone. */
export async function searchPatients(
  clinicId: string,
  query: string
): Promise<{ id: string; fullName: string; phone: string | null }[]> {
  if (!query.trim()) return [];
  const page = await listUsers(clinicId, { query, role: Role.PATIENT }, pageRequest(1, 8));
  return page.items.map(({ id, fullName, phone }) => ({ id, fullName, phone }));
}

/**
 * One clinic member's full detail for the admin user page. Returns null if the
 * user isn't a member of this clinic (keeps the page tenant-scoped).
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
      user: {
        select: { id: true, fullName: true, phone: true, user: { select: { email: true } } },
      },
    },
  });
  if (!member) return null;

  const appointmentCount = await prisma.appointment.count({
    where: { patientId: userId, clinicId },
  });
  const email = member.user.user.email ?? "";

  return {
    id: member.user.id,
    fullName: member.user.fullName,
    phone: member.user.phone,
    role: member.role,
    createdAt: member.createdAt,
    email,
    appointmentCount,
    claimed: email !== "",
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
 * the change only applies once they click it (/confirm-email).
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
    select: {
      user: {
        select: { fullName: true, user: { select: { email: true, passwordHash: true } } },
      },
      clinic: { select: { slug: true } },
    },
  });
  if (!member) return err("المريض غير موجود في هذه العيادة");

  const newEmail = normalizeEmail(newEmailRaw);
  if (!newEmail) return err("البريد الإلكتروني مطلوب");

  const login = member.user.user;
  if (login.email === newEmail) {
    return err("هذا هو البريد الحالي بالفعل");
  }

  const clash = await findAccountByEmail(clinicId, newEmail);
  if (clash && clash.id !== userId) {
    return err("هذا البريد مستخدم بحساب آخر");
  }

  // No password yet (WhatsApp / added by the team): confirming an address wouldn't
  // let them sign in. Set the email and send a set-password link instead.
  if (!login.passwordHash) {
    const res = await attachLoginEmail({ profileId: userId, email: newEmail, clinicId });
    if (!res.ok) return err(res.error);
    if (!res.invited) return err("تم حفظ البريد لكن تعذّر إرسال رابط تعيين كلمة المرور");
    return ok({ invited: true });
  }

  try {
    await sendEmailChange({
      userId,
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
    await deleteAccount(userId);
    return ok(undefined);
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل حذف المستخدم");
  }
}
