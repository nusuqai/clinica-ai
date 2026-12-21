"use server";

import { parseRuleExtras } from "@clinica/core/lib/validations/availability";
import { revalidatePath } from "next/cache";
import { prisma } from "@clinica/core/lib/prisma";
import { Role, type AppointmentStatus, type DayOfWeek } from "@prisma/client";
import { parseMode } from "@clinica/core/lib/availability/modes";
import * as QueueService from "@clinica/core/server/services/queue";

import { getClinicContext } from "@/lib/auth";
import * as DoctorService from "@clinica/core/server/services/doctors";
import * as AppointmentService from "@clinica/core/server/services/appointments";
import { listDoctorBranchIds } from "@clinica/core/server/services/branches";
import { resolveSpecialtyId } from "@clinica/core/server/services/specialties";
import { mapRecordsByAppointment } from "@clinica/core/server/services/treatments";
import { pageRequest, mapPage } from "@clinica/core/lib/pagination";

// ─── Guard ────────────────────────────────────────────────────────────────────

async function requireDoctor(): Promise<{
  userId: string;
  doctorId: string;
  clinicId: string;
}> {
  const ctx = await getClinicContext();
  if (!ctx || ctx.role !== Role.DOCTOR) throw new Error("غير مصرح");

  const doctor = await prisma.doctor.findFirst({
    where: { profileId: ctx.user.id, clinicId: ctx.clinic.id },
    select: { id: true },
  });
  if (!doctor) throw new Error("غير مصرح");

  return { userId: ctx.user.id, doctorId: doctor.id, clinicId: ctx.clinic.id };
}

// ─── Paged lists (infinite scroll) ─────────────────────────────────────────────

/** A page of my appointments (filtered), each flagged with whether a record was written. */
export async function myAppointmentsPageAction(
  filters: { status?: AppointmentStatus; patientQuery?: string; date?: string },
  page: number
) {
  const { doctorId, clinicId } = await requireDoctor();
  const result = await AppointmentService.getDoctorAppointmentsPage(
    doctorId,
    { status: filters.status, patientQuery: filters.patientQuery, date: filters.date },
    pageRequest(page)
  );
  // One query for the whole page rather than one per row.
  const records = await mapRecordsByAppointment(
    result.items.map((a) => a.id),
    clinicId
  );
  return mapPage(result, (a) => ({ ...a, hasRecord: records.has(a.id) }));
}

/** A page of the patients I've seen (searched by name/phone), most recent visit first. */
export async function myPatientsPageAction(query: string, page: number) {
  const { doctorId } = await requireDoctor();
  return DoctorService.getDoctorPatients(doctorId, pageRequest(page), query);
}

// ─── Appointment actions ──────────────────────────────────────────────────────

export async function updateAppointmentStatusAsDoctorAction(
  appointmentId: string,
  status: AppointmentStatus,
  cancellationReason?: string
) {
  const { doctorId } = await requireDoctor();

  const appt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorId },
  });
  if (!appt) return { error: "الموعد غير موجود أو غير مصرح" };

  const result = await AppointmentService.updateAppointmentStatus(
    appointmentId,
    status,
    cancellationReason
  );
  if (!result.ok) return { error: result.error };
  revalidatePath("/doctor/appointments", "page");
  revalidatePath("/doctor", "page");
  return { success: true };
}

/** Day-only booking: the doctor sets (or clears) the agreed time of their own visit. */
export async function setAppointmentTimeAsDoctorAction(appointmentId: string, time: string | null) {
  const { doctorId } = await requireDoctor();
  const appt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorId },
    select: { clinicId: true },
  });
  if (!appt) return { error: "الموعد غير موجود أو غير مصرح" };
  const res = await AppointmentService.setScheduledTime(appointmentId, time, appt.clinicId);
  if (!res.ok) return { error: res.error };
  revalidatePath("/doctor/appointments", "page");
  revalidatePath(`/doctor/appointments/${appointmentId}`, "page");
  return { success: true as const, ...res.data };
}

/** The doctor sets the price of a «يُحدَّد بعد الخدمة» line of their own visit. */
export async function setAppointmentItemPriceAsDoctorAction(
  appointmentId: string,
  itemId: string,
  price: number
) {
  const { doctorId } = await requireDoctor();
  const appt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorId },
    select: { clinicId: true },
  });
  if (!appt) return { error: "الموعد غير موجود أو غير مصرح" };
  const res = await AppointmentService.setItemPrice(appt.clinicId, appointmentId, itemId, price);
  if (!res.ok) return { error: res.error };
  revalidatePath(`/doctor/appointments/${appointmentId}`, "page");
  return { success: true as const };
}

export async function updateDoctorNotesAction(appointmentId: string, doctorNotes: string) {
  const { doctorId } = await requireDoctor();

  const appt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorId },
  });
  if (!appt) return { error: "الموعد غير موجود أو غير مصرح" };

  await prisma.appointment.update({
    where: { id: appointmentId },
    data: { doctorNotes },
  });

  revalidatePath("/doctor/appointments", "page");
  return { success: true };
}

// ─── Profile actions ──────────────────────────────────────────────────────────

export async function updateMyProfileAction(formData: FormData) {
  const { doctorId, clinicId } = await requireDoctor();

  const specialtyRes = await resolveSpecialtyId(clinicId, {
    specialtyId: (formData.get("specialtyId") as string) || null,
    newSpecialtyName: (formData.get("newSpecialtyName") as string) || null,
  });
  if (!specialtyRes.ok) return { error: specialtyRes.error };

  const result = await DoctorService.updateDoctor({
    doctorId,
    fullName: (formData.get("fullName") as string) || undefined,
    phone: (formData.get("phone") as string) || null,
    specialtyId: specialtyRes.data,
    bio: (formData.get("bio") as string) || undefined,
    clinicId,
  });

  if (!result.ok) return { error: result.error };
  revalidatePath("/doctor/profile", "page");
  revalidatePath("/doctor", "page");
  return { success: true };
}

// ─── Availability Rule actions ────────────────────────────────────────────────

export async function createMyRuleAction(formData: FormData) {
  const { doctorId, clinicId } = await requireDoctor();

  // Branch is required; if the form omits it, fall back to the doctor's single
  // branch when there's exactly one.
  let branchId = (formData.get("branchId") as string) || "";
  if (!branchId) {
    const branchIds = await listDoctorBranchIds(doctorId);
    if (branchIds.length === 1) branchId = branchIds[0];
    else return { error: "اختر الفرع لهذه القاعدة." };
  }

  const result = await DoctorService.createRule({
    doctorId,
    branchId,
    dayOfWeek: formData.get("dayOfWeek") as DayOfWeek,
    startTime: formData.get("startTime") as string,
    endTime: formData.get("endTime") as string,
    slotDurationMin: formData.get("slotDurationMin") ? Number(formData.get("slotDurationMin")) : 30,
    clinicId,
    mode: parseMode(formData.get("mode")),
    estimatedDurationMin: formData.get("estimatedDurationMin")
      ? Number(formData.get("estimatedDurationMin"))
      : null,
    ...parseRuleExtras(formData),
    referralOnly: formData.get("referralOnly") === "on",
    note: (formData.get("note") as string) || null,
  });
  if (!result.ok) return { error: result.error };
  revalidatePath("/doctor/schedule", "page");
  return { success: true };
}

export async function deleteMyRuleAction(ruleId: string) {
  const { doctorId } = await requireDoctor();

  const rule = await prisma.availabilityRule.findFirst({
    where: { id: ruleId, doctorId },
  });
  if (!rule) return { error: "القاعدة غير موجودة أو غير مصرح" };

  const result = await DoctorService.deleteRule(ruleId);
  if (!result.ok) return { error: result.error };
  revalidatePath("/doctor/schedule", "page");
  return { success: true };
}

export async function toggleMyRuleActiveAction(ruleId: string, isActive: boolean) {
  const { doctorId } = await requireDoctor();

  const rule = await prisma.availabilityRule.findFirst({
    where: { id: ruleId, doctorId },
  });
  if (!rule) return { error: "القاعدة غير موجودة أو غير مصرح" };

  const result = await DoctorService.toggleRuleActive(ruleId, isActive);
  if (!result.ok) return { error: result.error };
  revalidatePath("/doctor/schedule", "page");
  return { success: true };
}

export async function generateMySlotsAction(ruleId: string) {
  const { doctorId } = await requireDoctor();

  const rule = await prisma.availabilityRule.findFirst({
    where: { id: ruleId, doctorId },
  });
  if (!rule) return { error: "القاعدة غير موجودة أو غير مصرح" };

  const result = await DoctorService.generateSlotsForRule(ruleId, 30);
  if (!result.ok) return { error: result.error };
  revalidatePath("/doctor/schedule", "page");
  return { success: true, count: result.data.count };
}

export async function toggleMySlotBlockedAction(slotId: string) {
  const { doctorId } = await requireDoctor();

  const slot = await prisma.slot.findFirst({
    where: { id: slotId, doctorId },
  });
  if (!slot) return { error: "الموعد غير موجود أو غير مصرح" };

  const result = await DoctorService.toggleSlotBlocked(slotId);
  if (!result.ok) return { error: result.error };
  revalidatePath("/doctor/schedule", "page");
  return { success: true };
}

// ─── Order-based queue (doctor's own) ─────────────────────────────────────────

export async function getMyDayQueueAction(date: string) {
  const { doctorId } = await requireDoctor();
  const queue = await QueueService.getDayQueue(doctorId, new Date(date));
  // Day-only days have no serving queue (the team sets each visit's time).
  if (!queue || queue.rule?.mode === "DAY_ONLY") return { queue: null };
  return {
    queue: {
      id: queue.id,
      date,
      branchName: queue.branch?.name ?? null,
      currentOrder: queue.currentOrder,
      nextOrder: queue.nextOrder,
      dailyCap: queue.dailyCap,
      trackCurrentOrder: queue.trackCurrentOrder,
      patients: queue.appointments.map((a) => ({
        id: a.id,
        orderNumber: a.orderNumber,
        patientName: a.patient.fullName,
        status: a.status,
      })),
    },
  };
}

export async function advanceMyQueueAction(queueId: string, to: number | null) {
  const { doctorId } = await requireDoctor();
  const res = await QueueService.setCurrentOrder(queueId, to, doctorId);
  if (!res.ok) return { error: res.error };
  revalidatePath("/doctor/schedule", "page");
  return { success: true, currentOrder: res.data.currentOrder };
}

export async function toggleMyQueueTrackingAction(queueId: string, track: boolean) {
  const { doctorId } = await requireDoctor();
  const res = await QueueService.toggleQueueTracking(queueId, track, doctorId);
  if (!res.ok) return { error: res.error };
  revalidatePath("/doctor/schedule", "page");
  return { success: true };
}
