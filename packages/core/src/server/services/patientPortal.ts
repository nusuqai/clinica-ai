import "#server-only";
import { AppointmentStatus } from "@prisma/client";
import { modeTag, type DayModeTag } from "../../lib/availability/modes";
import {
  HEALTH_PROFILE_REQUIRED_ERROR,
  type AnswersMap,
  type HealthQuestionView,
} from "../../lib/health-profile";
import { mapPage, type PageRequest, type Paginated } from "../../lib/pagination";
import { prisma } from "../../lib/prisma";
import type { BookOwnInput } from "../../lib/validations/booking";
import { err, ok, type Result } from "./_result";
import { changeStatus, getPatientAppointmentsPage } from "./appointments";
import { bookQueueAppointment, bookSlotAppointment } from "./booking";
import { getPatientHealthProfile, missingForBooking } from "./health-profile";
import { notifyPatientCancelled } from "./staff/notifications";
import { mapRecordsByAppointment } from "./treatments";

// The signed-in patient's own side of the clinic's website.

export interface HistoryFilters {
  doctorId?: string;
  /** "YYYY-MM-DD": only visits on that day. */
  date?: string;
}

export interface PastVisit {
  id: string;
  status: AppointmentStatus;
  slot: { date: string } | null;
  /** The day of a booking without a slot. */
  bookingDate: string | null;
  branch: { name: string } | null;
  doctor: { profile: { fullName: string }; specialty: string };
  items: { serviceName: string }[];
  /** Was its treatment record written? */
  hasRecord: boolean;
}

/** Their finished visits, newest first. */
export async function listPastVisits(
  clinicId: string,
  patientId: string,
  { doctorId, date }: HistoryFilters,
  req: PageRequest
): Promise<Paginated<PastVisit>> {
  const page = await getPatientAppointmentsPage(
    patientId,
    clinicId,
    AppointmentStatus.COMPLETED,
    { doctorId, date },
    req
  );
  const records = await mapRecordsByAppointment(
    page.items.map((a) => a.id),
    clinicId
  );
  return mapPage(page, (a) => ({
    id: a.id,
    status: a.status,
    slot: a.slot && { date: a.slot.date.toISOString() },
    bookingDate: a.bookingDate?.toISOString() ?? null,
    branch: a.branch,
    doctor: { profile: { fullName: a.doctor.profile.fullName }, specialty: a.doctor.specialty },
    items: (a.items ?? []).map((i) => ({ serviceName: i.serviceName })),
    hasRecord: records.has(a.id),
  }));
}

export interface OwnBooking {
  id: string;
  /** Left out for a slot, whose time is already known. */
  mode?: DayModeTag;
  /** Null when the number is given on arrival, or never. */
  orderNumber?: number | null;
}

export async function bookOwn(
  clinicId: string,
  patientId: string,
  input: BookOwnInput
): Promise<Result<OwnBooking>> {
  // The first booking here needs the clinic's required health questions answered.
  if ((await missingForBooking(clinicId, patientId)).length > 0) {
    return err(HEALTH_PROFILE_REQUIRED_ERROR);
  }
  const visit = { clinicId, patientId, notes: input.notes, items: input.items };
  if ("slotId" in input) {
    const res = await bookSlotAppointment({ ...visit, slotId: input.slotId });
    return res.ok ? ok({ id: res.data.id }) : res;
  }
  const { doctorId, date } = input;
  const res = await bookQueueAppointment({ ...visit, doctorId, date: new Date(date) });
  if (!res.ok) return res;
  const { id, mode, orderNumber } = res.data;
  return ok({ id, mode: modeTag(mode) as DayModeTag, orderNumber });
}

export async function isOwnVisit(patientId: string, id: string): Promise<boolean> {
  return (await prisma.appointment.count({ where: { id, patientId } })) > 0;
}

/** Cancels their own visit, and tells the team. */
export async function cancelOwn(clinicId: string, id: string): Promise<Result<void>> {
  const res = await changeStatus(clinicId, id, AppointmentStatus.CANCELLED);
  if (res.ok) await notifyPatientCancelled(id);
  return res;
}

export interface BookingQuestions {
  required: boolean;
  /** Every question the patient may see, so a follow-up can appear as they answer. */
  questions: HealthQuestionView[];
  answers: AnswersMap;
  missingIds: string[];
}

/** The health questions to ask before their first booking here. Nobody who has booked
 *  before is held up by them. */
export async function bookingQuestions(
  clinicId: string,
  patientId: string
): Promise<BookingQuestions> {
  const missing = await missingForBooking(clinicId, patientId);
  if (missing.length === 0) return { required: false, questions: [], answers: {}, missingIds: [] };
  const view = await getPatientHealthProfile(clinicId, patientId, { audience: "PATIENT" });
  return {
    required: true,
    questions: view.sections.flatMap((s) => s.questions),
    answers: view.answers,
    missingIds: missing.map((q) => q.id),
  };
}
