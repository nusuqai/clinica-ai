import "#server-only";
import { Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { can, canAny, type ClinicContext } from "../../lib/auth-context";
import { isDashboardRole } from "../../lib/permissions";
import { inBranchScope } from "../../lib/branch-scope";
import { FORBIDDEN, missing, type Refused } from "./_result";

// THE access rules for a single appointment's detail page, in one place so the
// doctor, admin and patient routes cannot drift apart. Kept out of any
// "use server" module on purpose: everything exported from one becomes a
// callable endpoint, and an authorization helper has no business being one.
//
// The clinic always comes from the request host, so a patient signed in at
// demo.clinica-ai.nusuqai.com is authorized against demo's appointments only.

export type AppointmentViewAccess =
  | {
      ok: true;
      clinicId: string;
      role: Role;
      viewerId: string;
      /** May write the clinical side: the record and the visit attachments. */
      canEdit: boolean;
      /** May see the clinical side at all. False only for staff who manage
          appointments but not medical records. */
      canViewRecords: boolean;
    }
  | Refused;

/**
 * Authorizes a READ of one appointment's full page.
 *
 *   ADMIN   — any appointment in their clinic; may edit (file/attach).
 *   STAFF   — given "medical_records": any appointment, with the clinical side
 *             (record + attachments). Given only "appointments": appointments
 *             in their own branches, booking details only.
 *   DOCTOR  — only their own appointments here; may edit.
 *   PATIENT — only their own appointments; read-only (canEdit = false).
 */
export async function authorizeAppointmentView(
  ctx: ClinicContext | null,
  appointmentId: string
): Promise<AppointmentViewAccess> {
  if (!ctx) return FORBIDDEN;

  const appt = await prisma.appointment.findFirst({
    where: { id: appointmentId, clinicId: ctx.clinic.id },
    select: {
      id: true,
      patientId: true,
      branchId: true,
      doctor: { select: { profileId: true } },
    },
  });
  if (!appt) return missing("الموعد غير موجود");

  if (isDashboardRole(ctx.role)) {
    // "medical_records" is clinic-wide (a patient's full history, any branch),
    // so it opens any visit. "appointments" alone is held to the member's
    // branches — same "not found" as a missing row, so nothing is revealed.
    const records = can(ctx, "medical_records");
    const viaAppointments = can(ctx, "appointments") && inBranchScope(ctx.branchIds, appt.branchId);
    if (!records && !viaAppointments) {
      return canAny(ctx, ["appointments", "medical_records"])
        ? missing("الموعد غير موجود")
        : FORBIDDEN;
    }
    return {
      ok: true,
      clinicId: ctx.clinic.id,
      role: ctx.role,
      viewerId: ctx.user.id,
      canEdit: records,
      canViewRecords: records,
    };
  }

  if (ctx.role === Role.PATIENT) {
    if (appt.patientId !== ctx.user.id) return FORBIDDEN;
    return {
      ok: true,
      clinicId: ctx.clinic.id,
      role: ctx.role,
      viewerId: ctx.user.id,
      canEdit: false,
      canViewRecords: true,
    };
  }

  if (ctx.role === Role.DOCTOR) {
    if (appt.doctor.profileId !== ctx.user.id) return FORBIDDEN;
    return {
      ok: true,
      clinicId: ctx.clinic.id,
      role: ctx.role,
      viewerId: ctx.user.id,
      canEdit: true,
      canViewRecords: true,
    };
  }

  return FORBIDDEN;
}

export type AppointmentStaffWrite =
  { ok: true; clinicId: string; userId: string; role: Role } | Refused;

/**
 * Authorizes a staff WRITE against an appointment's clinical side (its record and
 * attachments). ADMIN — and STAFF holding "medical_records" — may write on any
 * appointment in their clinic; a DOCTOR only on their own. Patients never do.
 */
export async function authorizeAppointmentStaffWrite(
  ctx: ClinicContext | null,
  appointmentId: string
): Promise<AppointmentStaffWrite> {
  if (!ctx) return FORBIDDEN;

  const appt = await prisma.appointment.findFirst({
    where: { id: appointmentId, clinicId: ctx.clinic.id },
    select: { id: true, doctor: { select: { profileId: true } } },
  });
  if (!appt) return missing("الموعد غير موجود");

  if (can(ctx, "medical_records")) {
    return { ok: true, clinicId: ctx.clinic.id, userId: ctx.user.id, role: ctx.role };
  }

  if (ctx.role === Role.DOCTOR && appt.doctor.profileId === ctx.user.id) {
    return { ok: true, clinicId: ctx.clinic.id, userId: ctx.user.id, role: ctx.role };
  }

  return FORBIDDEN;
}

/**
 * Authorizes completing a visit: staff with "appointments", within their
 * branches, or the DOCTOR whose visit it is.
 */
export async function authorizeCompletion(
  ctx: ClinicContext,
  appointmentId: string
): Promise<{ ok: true } | Refused> {
  const staff = can(ctx, "appointments");
  if (!staff && ctx.role !== Role.DOCTOR) return FORBIDDEN;
  const appt = await prisma.appointment.findFirst({
    where: { id: appointmentId, clinicId: ctx.clinic.id },
    select: { branchId: true, doctor: { select: { profileId: true } } },
  });
  const may =
    appt &&
    (staff ? inBranchScope(ctx.branchIds, appt.branchId) : appt.doctor.profileId === ctx.user.id);
  return may ? { ok: true } : missing("الموعد غير موجود");
}
