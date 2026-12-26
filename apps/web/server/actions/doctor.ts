"use server";

import type { AppointmentStatus } from "@prisma/client";
import { api, dataOrThrow, done, route, withQuery } from "@/lib/api";
import type { Paginated } from "@clinica/core/lib/pagination";
import type { RuleDraft } from "@clinica/core/lib/validations/availability";
import type { DoctorProfileValues } from "@clinica/core/lib/validations/doctor";
import type { SetScheduledTimeResult } from "@clinica/core/server/services/appointments";
import type { OwnAppointment, OwnPatient } from "@clinica/core/server/services/doctorPortal";

// The doctor's own dashboard: apps/api/src/modules/doctor-portal.

const HOME = "/doctor";
const APPOINTMENTS = "/doctor/appointments";
const APPOINTMENT = "/doctor/appointments/[id]";
const SCHEDULE = "/doctor/schedule";

// ─── Lists (endless scroll) ───────────────────────────────────────────────────

export async function myAppointmentsPageAction(
  filters: { status?: AppointmentStatus; patientQuery?: string; date?: string },
  page: number
): Promise<Paginated<OwnAppointment>> {
  return dataOrThrow(await api.get(withQuery("doctor/appointments", { ...filters, page })));
}

/** The patients I've seen, the latest visit first. */
export async function myPatientsPageAction(
  query: string,
  page: number
): Promise<Paginated<OwnPatient>> {
  return dataOrThrow(await api.get(withQuery("doctor/patients", { query, page })));
}

// ─── My appointments ──────────────────────────────────────────────────────────

export async function updateAppointmentStatusAsDoctorAction(
  appointmentId: string,
  status: AppointmentStatus,
  cancellationReason?: string
) {
  const path = route`doctor/appointments/${appointmentId}/status`;
  return done(await api.put(path, { status, cancellationReason }), APPOINTMENTS, APPOINTMENT, HOME);
}

/** Day-only visit: sets (or clears) the exact time agreed with the patient. */
export async function setAppointmentTimeAsDoctorAction(appointmentId: string, time: string | null) {
  const path = route`doctor/appointments/${appointmentId}/time`;
  const res = await api.put<SetScheduledTimeResult>(path, { time });
  if (!res.ok) return { error: res.error };
  done(res, APPOINTMENTS, APPOINTMENT);
  return { success: true as const, ...res.data };
}

export async function setAppointmentItemPriceAsDoctorAction(
  appointmentId: string,
  itemId: string,
  price: number
) {
  const path = route`doctor/appointments/${appointmentId}/items/${itemId}/price`;
  return done(await api.put(path, { price }), APPOINTMENT);
}

export async function updateDoctorNotesAction(appointmentId: string, notes: string) {
  const path = route`doctor/appointments/${appointmentId}/notes`;
  return done(await api.put(path, { notes }), APPOINTMENTS, APPOINTMENT);
}

// ─── My profile and schedule ──────────────────────────────────────────────────

export async function updateMyProfileAction(values: DoctorProfileValues) {
  return done(await api.put("doctor/profile", values), "/doctor/profile", HOME);
}

export async function createMyRuleAction(rule: RuleDraft) {
  return done(await api.post("doctor/rules", rule), SCHEDULE);
}

export async function deleteMyRuleAction(ruleId: string) {
  return done(await api.delete(route`doctor/rules/${ruleId}`), SCHEDULE);
}

export async function toggleMyRuleActiveAction(ruleId: string, isActive: boolean) {
  return done(await api.patch(route`doctor/rules/${ruleId}`, { isActive }), SCHEDULE);
}

export async function generateMySlotsAction(ruleId: string) {
  const res = await api.post<{ count: number }>(route`doctor/rules/${ruleId}/slots`);
  if (!res.ok) return { error: res.error };
  done(res, SCHEDULE);
  return { success: true as const, count: res.data.count };
}

export async function toggleMySlotBlockedAction(slotId: string) {
  return done(await api.post(route`doctor/slots/${slotId}/toggle-blocked`), SCHEDULE);
}
