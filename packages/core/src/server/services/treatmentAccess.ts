import "#server-only";
import { Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { can, type ClinicContext } from "../../lib/auth-context";
import { FORBIDDEN, missing, type Refused } from "./_result";

// THE access rules for medical history, in one place so the doctor, admin and
// patient pages cannot drift apart. Kept out of server/actions/treatments.ts on
// purpose: everything exported from a "use server" module becomes a callable
// endpoint, and an authorization helper has no business being one.

export type HistoryAccess = { ok: true; clinicId: string; role: Role } | Refused;

/**
 * Authorizes a READ of one patient's history, for whichever role the caller
 * holds. The clinic always comes from the request host, so a patient signed in
 * at demo.clinica-ai.nusuqai.com is authorized for demo's records and only
 * those — the same Profile at another clinic is a different history.
 *
 *   ADMIN   — any patient in their clinic (as does STAFF holding the
 *             "medical_records" permission).
 *   PATIENT — themselves, nobody else.
 *   DOCTOR  — a patient they have treated here (an appointment exists between
 *             the two). They then see the clinic's whole record for that
 *             patient, not only their own entries: a previous doctor's
 *             diagnosis is exactly what makes a history clinically useful.
 *             A doctor with no appointment for that patient gets nothing.
 */
export async function authorizePatientHistory(
  ctx: ClinicContext | null,
  patientId: string
): Promise<HistoryAccess> {
  if (!ctx) return FORBIDDEN;

  if (can(ctx, "medical_records")) {
    return { ok: true, clinicId: ctx.clinic.id, role: ctx.role };
  }

  if (ctx.role === Role.PATIENT) {
    if (ctx.user.id !== patientId) return FORBIDDEN;
    return { ok: true, clinicId: ctx.clinic.id, role: ctx.role };
  }

  if (ctx.role === Role.DOCTOR) {
    const doctor = await prisma.doctor.findFirst({
      where: { profileId: ctx.user.id, clinicId: ctx.clinic.id },
      select: { id: true },
    });
    if (!doctor) return FORBIDDEN;

    const treated = await prisma.appointment.findFirst({
      where: { clinicId: ctx.clinic.id, doctorId: doctor.id, patientId },
      select: { id: true },
    });
    if (!treated) return FORBIDDEN;

    return { ok: true, clinicId: ctx.clinic.id, role: ctx.role };
  }

  return FORBIDDEN;
}

/**
 * Authorizes EDITING one record: a member holding "medical_records", or the
 * DOCTOR it belongs to. Seeing another doctor's record isn't a right to change it.
 */
export async function authorizeRecordEdit(
  ctx: ClinicContext,
  recordId: string
): Promise<{ ok: true } | Refused> {
  const record = await prisma.treatmentRecord.findFirst({
    where: { id: recordId, clinicId: ctx.clinic.id },
    select: { doctor: { select: { profileId: true } } },
  });
  if (!record) return missing("السجل غير موجود");
  const own = ctx.role === Role.DOCTOR && record.doctor.profileId === ctx.user.id;
  return own || can(ctx, "medical_records") ? { ok: true } : FORBIDDEN;
}

/** Authorizes reading one record's edit history: whoever may read the patient's. */
export async function authorizeRecordRevisions(
  ctx: ClinicContext,
  recordId: string
): Promise<{ ok: true } | Refused> {
  const record = await prisma.treatmentRecord.findFirst({
    where: { id: recordId, clinicId: ctx.clinic.id },
    select: { patientId: true },
  });
  return record ? authorizePatientHistory(ctx, record.patientId) : missing("السجل غير موجود");
}
