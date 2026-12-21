import "server-only";
import * as Access from "@clinica/core/server/services/appointmentAccess";
import { getClinicContext } from "@/lib/auth";

// The access rules live in core; here they run against the current request.

export async function authorizeAppointmentView(appointmentId: string) {
  return Access.authorizeAppointmentView(await getClinicContext(), appointmentId);
}

export async function authorizeAppointmentStaffWrite(appointmentId: string) {
  return Access.authorizeAppointmentStaffWrite(await getClinicContext(), appointmentId);
}
