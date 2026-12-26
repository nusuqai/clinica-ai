import "#server-only";
import type { ClinicContext } from "../../lib/auth-context";
import { missing } from "../services/_result";
import { authorizeAppointmentView } from "../services/appointmentAccess";
import { getAppointmentForDetail } from "../services/appointments";
import { listAppointmentAttachments } from "../services/attachments";
import { getRecordForAppointment } from "../services/treatments";

const NOT_FOUND = missing("الموعد غير موجود");

/** One appointment's page, for its patient, its doctor or the team. Someone who may not see
 *  it is told it doesn't exist. */
export async function appointmentPage(ctx: ClinicContext, id: string) {
  const access = await authorizeAppointmentView(ctx, id);
  if (!access.ok) return NOT_FOUND;
  const { clinicId, canEdit, canViewRecords } = access;
  const [appointment, record, attachments] = await Promise.all([
    getAppointmentForDetail(id, clinicId),
    // The clinical side: a member who only manages appointments sees the booking alone.
    canViewRecords ? getRecordForAppointment(id, clinicId) : null,
    canViewRecords ? listAppointmentAttachments(id, clinicId) : [],
  ]);
  if (!appointment) return NOT_FOUND;
  return {
    ok: true as const,
    data: { appointment, record, attachments, canEdit, canViewRecords },
  };
}
