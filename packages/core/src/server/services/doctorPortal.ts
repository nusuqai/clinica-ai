import "#server-only";
import { Role, type AppointmentStatus } from "@prisma/client";
import type { ClinicContext } from "../../lib/auth-context";
import { mapPage, type PageRequest, type Paginated } from "../../lib/pagination";
import { prisma } from "../../lib/prisma";
import { getDoctorAppointmentsPage } from "./appointments";
import { getDoctorPatients } from "./doctors";
import { mapRecordsByAppointment } from "./treatments";

// The doctor's own dashboard: what a signed-in doctor sees and may change of their work.

/** The caller's own doctor row in this clinic; null when they aren't a doctor here. */
export async function ownDoctorId(ctx: ClinicContext): Promise<string | null> {
  if (ctx.role !== Role.DOCTOR) return null;
  const doctor = await prisma.doctor.findFirst({
    where: { profileId: ctx.user.id, clinicId: ctx.clinic.id },
    select: { id: true },
  });
  return doctor?.id ?? null;
}

export async function ownsAppointment(doctorId: string, id: string): Promise<boolean> {
  return (await prisma.appointment.count({ where: { id, doctorId } })) > 0;
}
export async function ownsRule(doctorId: string, id: string): Promise<boolean> {
  return (await prisma.availabilityRule.count({ where: { id, doctorId } })) > 0;
}
export async function ownsSlot(doctorId: string, id: string): Promise<boolean> {
  return (await prisma.slot.count({ where: { id, doctorId } })) > 0;
}

export interface OwnAppointment {
  id: string;
  status: AppointmentStatus;
  patient: { fullName: string; phone: string | null };
  slot: { date: string; startTime: string; endTime: string } | null;
  /** The day of a booking without a slot. */
  bookingDate: string | null;
  orderNumber: number | null;
  dayOnly: boolean;
  scheduledTime: string | null;
  cancellationReason: string | null;
  patientNotes: string | null;
  doctorNotes: string | null;
  /** Was its treatment record written? */
  hasRecord: boolean;
}

export async function listOwnAppointments(
  doctorId: string,
  clinicId: string,
  filters: { status?: AppointmentStatus; patientQuery?: string; date?: string },
  req: PageRequest
): Promise<Paginated<OwnAppointment>> {
  const page = await getDoctorAppointmentsPage(doctorId, filters, req);
  const records = await mapRecordsByAppointment(
    page.items.map((a) => a.id),
    clinicId
  );
  return mapPage(page, (a) => ({
    id: a.id,
    status: a.status,
    patient: a.patient,
    slot: a.slot && {
      date: a.slot.date.toISOString(),
      startTime: a.slot.startTime.toISOString(),
      endTime: a.slot.endTime.toISOString(),
    },
    bookingDate: a.bookingDate?.toISOString() ?? null,
    orderNumber: a.orderNumber,
    dayOnly: a.dayOnly,
    scheduledTime: a.scheduledTime,
    cancellationReason: a.cancellationReason,
    patientNotes: a.patientNotes,
    doctorNotes: a.doctorNotes,
    hasRecord: records.has(a.id),
  }));
}

/** The patients they have seen, the latest visit first. */
export async function listOwnPatients(doctorId: string, req: PageRequest, query?: string) {
  const page = await getDoctorPatients(doctorId, req, query);
  return mapPage(page, (p) => ({
    ...p,
    lastAppointmentDate: p.lastAppointmentDate?.toISOString() ?? null,
  }));
}
export type OwnPatient = Awaited<ReturnType<typeof listOwnPatients>>["items"][number];

export async function setDoctorNotes(appointmentId: string, doctorNotes: string): Promise<void> {
  await prisma.appointment.update({ where: { id: appointmentId }, data: { doctorNotes } });
}
