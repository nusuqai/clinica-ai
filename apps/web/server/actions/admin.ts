"use server";

import { revalidatePath } from "next/cache";
import type { AppointmentStatus } from "@prisma/client";
import { api, dataOrThrow, route, withQuery, type ApiResult } from "@/lib/api";
import type { DayModeTag } from "@clinica/core/lib/availability/modes";
import type { Paginated } from "@clinica/core/lib/pagination";
import type {
  BranchInput,
  ClinicInfoInput,
  NewPatientInput,
  PatientEmailValues,
  PatientProfileInput,
} from "@clinica/core/lib/validations/admin";
import type { BookOnBehalfValues } from "@clinica/core/lib/validations/appointments";
import type { RuleDraft } from "@clinica/core/lib/validations/availability";
import type { DoctorFormValues } from "@clinica/core/lib/validations/doctor";
import type {
  AdminAppointment,
  SetScheduledTimeResult,
} from "@clinica/core/server/services/appointments";
import type { DayOnlyDate, MoveDayOnlyResult } from "@clinica/core/server/services/booking";
import type { DaySlot, DoctorListItem } from "@clinica/core/server/services/doctors";
import type { KnowledgeDocItem } from "@clinica/core/server/services/knowledge";
import type { DayQueueView } from "@clinica/core/server/services/queue";
import type { searchPatients } from "@clinica/core/server/services/users";

// The clinic dashboard: apps/api/src/modules/{doctors,appointments,patients,clinic}.

type ActionResult = { success?: true; error?: string };

/** Answers the component, and refreshes the pages that show what changed. */
function done(res: ApiResult<unknown>, ...pages: string[]): ActionResult {
  if (!res.ok) return { error: res.error };
  for (const page of pages) revalidatePath(page, "page");
  return { success: true };
}

const DOCTORS = "/admin/doctors";
const DOCTOR = "/admin/doctors/[id]";
const PATIENTS = "/admin/patients";
const PATIENT = "/admin/patients/[id]";
const APPOINTMENT = "/admin/appointments/[id]";
const BRANCHES = "/admin/branches";
const SPECIALTIES = "/admin/specialties";

// ─── Doctors ──────────────────────────────────────────────────────────────────

export interface DoctorTableFilters {
  query?: string;
  specialtyId?: string;
  branchId?: string;
  status?: string;
}

export async function doctorsPageAction(
  filters: DoctorTableFilters,
  page: number
): Promise<Paginated<DoctorListItem>> {
  return dataOrThrow(await api.get(withQuery("doctors", { ...filters, page })));
}

export async function createDoctorAction(values: DoctorFormValues) {
  return done(await api.post("doctors", values), DOCTORS);
}

export async function updateDoctorAction(doctorId: string, values: DoctorFormValues) {
  return done(await api.put(route`doctors/${doctorId}`, values), DOCTORS, DOCTOR);
}

export async function setDoctorActiveAction(doctorId: string, isActive: boolean) {
  return done(await api.patch(route`doctors/${doctorId}`, { isActive }), DOCTORS);
}

export async function deleteDoctorAction(doctorId: string) {
  return done(await api.delete(route`doctors/${doctorId}`), DOCTORS, PATIENTS);
}

// ─── Schedules: rules and slots ───────────────────────────────────────────────

export async function getDoctorRulesAction(doctorId: string) {
  const res = await api.get<RuleDraft[]>(route`doctors/${doctorId}/rules`);
  return res.ok ? { rules: res.data } : { error: res.error };
}

export async function createRuleAction(doctorId: string, rule: RuleDraft) {
  return done(await api.post(route`doctors/${doctorId}/rules`, rule), DOCTOR);
}

export async function deleteRuleAction(ruleId: string) {
  return done(await api.delete(route`availability-rules/${ruleId}`), DOCTOR);
}

export async function toggleRuleActiveAction(ruleId: string, isActive: boolean) {
  return done(await api.patch(route`availability-rules/${ruleId}`, { isActive }), DOCTOR);
}

export async function generateSlotsAction(ruleId: string) {
  const res = await api.post<{ count: number }>(route`availability-rules/${ruleId}/slots`);
  if (!res.ok) return { error: res.error };
  done(res, DOCTOR);
  return { success: true as const, count: res.data.count };
}

/** One day's slots, loaded when the day is opened. */
export async function getDoctorDaySlotsAction(doctorId: string, date: string): Promise<DaySlot[]> {
  return dataOrThrow(await api.get(withQuery(route`doctors/${doctorId}/slots`, { date })));
}

export async function toggleSlotBlockedAction(slotId: string) {
  return done(await api.post(route`slots/${slotId}/toggle-blocked`), DOCTOR);
}

// ─── The day's queue ──────────────────────────────────────────────────────────

export async function getDayQueueAction(
  doctorId: string,
  date: string
): Promise<{ queue: DayQueueView | null }> {
  return dataOrThrow(await api.get(withQuery(route`doctors/${doctorId}/queue`, { date })));
}

/** "Next patient": finishes the current one and calls the next. */
export async function completeCurrentAndAdvanceAction(queueId: string) {
  return done(await api.post(route`queues/${queueId}/next`), DOCTOR);
}

export async function toggleQueueTrackingAction(queueId: string, enabled: boolean) {
  return done(await api.put(route`queues/${queueId}/tracking`, { enabled }), DOCTOR);
}

/** Checks a patient in at the clinic, giving them their number. */
export async function markArrivedAction(appointmentId: string) {
  return done(await api.post(route`appointments/${appointmentId}/arrive`), DOCTOR);
}

export async function skipOrderAction(appointmentId: string) {
  return done(await api.post(route`appointments/${appointmentId}/skip`), DOCTOR);
}

export async function recallOrderAction(appointmentId: string) {
  return done(await api.post(route`appointments/${appointmentId}/recall`), DOCTOR);
}

// ─── Appointments ─────────────────────────────────────────────────────────────

export interface AppointmentListFilters {
  status?: AppointmentStatus;
  doctorId?: string;
  branchId?: string;
  patientQuery?: string;
  date?: string;
}

/** A page of the clinic's appointments: the board's columns and the doctor's tab. */
export async function appointmentsPageAction(
  filters: AppointmentListFilters,
  page: number
): Promise<Paginated<AdminAppointment>> {
  return dataOrThrow(await api.get(withQuery("appointments", { ...filters, page })));
}

/** A board column's next cards: the rows after the first `offset` it already shows. */
export async function appointmentsAfterAction(
  filters: AppointmentListFilters,
  offset: number
): Promise<Paginated<AdminAppointment>> {
  return dataOrThrow(await api.get(withQuery("appointments", { ...filters, offset })));
}

/** Refreshes no page: the board already moved the card, and a re-render would take its
 *  scrolled-in cards back to the first ones. */
export async function updateAppointmentStatusAction(
  appointmentId: string,
  status: AppointmentStatus,
  cancellationReason?: string
) {
  return done(
    await api.put(route`appointments/${appointmentId}/status`, { status, cancellationReason })
  );
}

/** Day-only visit: sets (or clears) the exact time agreed with the patient. */
export async function setAppointmentTimeAction(appointmentId: string, time: string | null) {
  const res = await api.put<SetScheduledTimeResult>(route`appointments/${appointmentId}/time`, {
    time,
  });
  if (!res.ok) return { error: res.error };
  done(res, APPOINTMENT);
  return { success: true as const, ...res.data };
}

export async function setAppointmentItemPriceAction(
  appointmentId: string,
  itemId: string,
  price: number
) {
  return done(
    await api.put(route`appointments/${appointmentId}/items/${itemId}/price`, { price }),
    APPOINTMENT
  );
}

/** Day-only visit: the days it can be moved to. */
export async function dayOnlyDatesAction(appointmentId: string) {
  const res = await api.get<DayOnlyDate[]>(route`appointments/${appointmentId}/day-only-dates`);
  return { dates: res.ok ? res.data : [] };
}

export async function moveDayOnlyAppointmentAction(
  appointmentId: string,
  date: string,
  time: string | null,
  branchId?: string | null
) {
  const res = await api.put<MoveDayOnlyResult>(route`appointments/${appointmentId}/date`, {
    date,
    time,
    branchId,
  });
  if (!res.ok) return { error: res.error };
  done(res, APPOINTMENT);
  return { success: true as const, ...res.data };
}

/** Books for a patient on the phone or at the desk. */
export async function adminBookAppointmentAction(input: BookOnBehalfValues): Promise<{
  ok: boolean;
  error?: string;
  mode?: DayModeTag;
  orderNumber?: number | null;
}> {
  const res = await api.post<{ mode?: DayModeTag; orderNumber?: number | null }>(
    "appointments",
    input
  );
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath("/admin/appointments", "page");
  return { ok: true, mode: res.data.mode, orderNumber: res.data.orderNumber };
}

// ─── Patients ─────────────────────────────────────────────────────────────────

/** The booking window's patient picker. */
export async function searchPatientsAction(
  query: string
): Promise<Awaited<ReturnType<typeof searchPatients>>> {
  return dataOrThrow(await api.get(withQuery("patients/search", { query })));
}

/** The team adds a patient by hand (name + phone, optional email for web login). */
export async function createPatientAction(values: NewPatientInput) {
  const res = await api.post<{
    patientId: string;
    linked: boolean;
    invited: boolean;
    emailError?: string;
  }>("patients", values);
  if (!res.ok) return { error: res.error, existingPatientId: res.details?.existingPatientId };
  done(res, PATIENTS);
  return { success: true as const, ...res.data };
}

export async function updatePatientProfileAction(userId: string, values: PatientProfileInput) {
  return done(await api.put(route`patients/${userId}`, values), PATIENT, PATIENTS);
}

export async function changePatientEmailAction(userId: string, values: PatientEmailValues) {
  const res = await api.put<{ invited: boolean }>(route`patients/${userId}/email`, values);
  if (!res.ok) return { error: res.error };
  done(res, PATIENT, PATIENTS);
  return { success: true as const, invited: res.data.invited };
}

// ─── The clinic: branches, details, specialties ───────────────────────────────

export async function createBranchAction(input: BranchInput) {
  return done(await api.post("branches", input), BRANCHES);
}

export async function updateBranchAction(branchId: string, input: BranchInput) {
  return done(await api.put(route`branches/${branchId}`, input), BRANCHES);
}

export async function setBranchActiveAction(branchId: string, isActive: boolean) {
  return done(await api.patch(route`branches/${branchId}`, { isActive }), BRANCHES);
}

export async function setMainBranchAction(branchId: string) {
  return done(await api.put(route`branches/${branchId}/main`), BRANCHES);
}

export async function deleteBranchAction(branchId: string) {
  return done(await api.delete(route`branches/${branchId}`), BRANCHES);
}

export async function updateClinicInfoAction(input: ClinicInfoInput) {
  return done(await api.put("clinic", input), "/admin/settings");
}

export async function createSpecialtyAction(name: string) {
  return done(await api.post("specialties", { name }), SPECIALTIES, DOCTORS);
}

export async function renameSpecialtyAction(specialtyId: string, name: string) {
  return done(await api.patch(route`specialties/${specialtyId}`, { name }), SPECIALTIES, DOCTORS);
}

export async function deleteSpecialtyAction(specialtyId: string) {
  return done(await api.delete(route`specialties/${specialtyId}`), SPECIALTIES, DOCTORS);
}

// ─── Knowledge ────────────────────────────────────────────────────────────────

/** Read-only here: the platform team writes the docs (platformKnowledge.ts). */
export async function knowledgePageAction(
  filters: { query?: string; status?: string },
  page: number
): Promise<Paginated<KnowledgeDocItem>> {
  return dataOrThrow(await api.get(withQuery("knowledge", { ...filters, page })));
}
