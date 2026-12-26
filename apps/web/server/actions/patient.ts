"use server";

import { revalidatePath } from "next/cache";
import { api, dataOrThrow, done, route, withQuery, type ApiResult } from "@/lib/api";
import type { AvailableDay } from "@clinica/core/server/services/doctors";
import type { QueueDay } from "@clinica/core/server/services/bookingOptions";
import type { BookingItemRequest } from "@clinica/core/server/services/booking";
import type {
  BookingQuestions,
  HistoryFilters,
  OwnBooking,
  PastVisit,
} from "@clinica/core/server/services/patientPortal";
import type { PublicDoctor, PublicProvider } from "@clinica/core/server/services/publicSite";
import type { TreatmentRecordView } from "@clinica/core/server/services/treatments";
import type { Paginated } from "@clinica/core/lib/pagination";

// The clinic's website and the patient's own pages: apps/api/src/modules/site,
// modules/patient-portal and modules/appointments/booking-options.controller.ts.

/** The clinic's home page shows the patient's bookings, packages and name. */
const HOME = "/";
const PROFILE = "/profile";

export async function updateProfileAction(fullName: string, phone: string) {
  return done(await api.put("my/profile", { fullName, phone }), HOME, PROFILE);
}

export async function saveMyHealthAnswersAction(answers: Record<string, unknown>) {
  return done(await api.put("my/health-answers", { answers }), PROFILE);
}

// ─── History: endless lists ───────────────────────────────────────────────────

export async function myPastVisitsPageAction(filters: HistoryFilters, page: number) {
  return dataOrThrow(
    await api.get<Paginated<PastVisit>>(withQuery("my/visits", { ...filters, page }))
  );
}

export async function myRecordsPageAction(
  filters: HistoryFilters & { query?: string },
  page: number
) {
  return dataOrThrow(
    await api.get<Paginated<TreatmentRecordView>>(withQuery("my/records", { ...filters, page }))
  );
}

// ─── The website: open to everyone ────────────────────────────────────────────

export async function publicDoctorsPageAction(
  filters: { query?: string; specialtyId?: string },
  page: number
) {
  return dataOrThrow(
    await api.get<Paginated<PublicDoctor>>(withQuery("site/doctors", { ...filters, page }))
  );
}

/** Who provides a service: the catalog's "book" button. */
export async function publicServiceProvidersAction(serviceId: string): Promise<PublicProvider[]> {
  const res = await api.get<PublicProvider[]>(route`site/services/${serviceId}/providers`);
  return res.ok ? res.data : [];
}

// ─── Free times: for the patient, and for the team booking for one ────────────

export async function getAvailableDaysAction(doctorId: string, serviceIds: string[]) {
  const path = route`booking/doctors/${doctorId}/days`;
  return dataOrThrow(await api.get<AvailableDay[]>(withQuery(path, { serviceIds })));
}

export async function getAvailableSlotsAction(
  doctorId: string,
  date: string,
  serviceIds: string[]
) {
  const path = route`booking/doctors/${doctorId}/slots`;
  return dataOrThrow(
    await api.get<{ id: string; startTime: string; endTime: string }[]>(
      withQuery(path, { date, serviceIds })
    )
  );
}

/** A day without fixed times; null when the doctor has none that day. */
export async function getOrderBookingInfoAction(
  doctorId: string,
  date: string,
  serviceIds: string[]
) {
  const path = route`booking/doctors/${doctorId}/queue`;
  const res = await api.get<{ queue: QueueDay | null }>(withQuery(path, { date, serviceIds }));
  return dataOrThrow(res).queue;
}

// ─── Booking ──────────────────────────────────────────────────────────────────

/** The health questions to ask before a first booking. */
export async function myHealthProfileStatusAction() {
  return dataOrThrow(await api.get<BookingQuestions>("my/booking-questions"));
}

export async function bookAppointmentAction(
  slotId: string,
  notes?: string,
  items?: BookingItemRequest[]
) {
  return booked(await api.post<OwnBooking>("my/appointments", { slotId, notes, items }));
}

export async function bookOrderAppointmentAction(
  doctorId: string,
  date: string,
  notes?: string,
  items?: BookingItemRequest[]
) {
  return booked(await api.post<OwnBooking>("my/appointments", { doctorId, date, notes, items }));
}

function booked(res: ApiResult<OwnBooking>) {
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath(HOME, "page");
  return { ok: true, mode: res.data.mode, orderNumber: res.data.orderNumber };
}

export async function cancelAppointmentAction(appointmentId: string) {
  return done(await api.post(route`my/appointments/${appointmentId}/cancel`), HOME);
}

/** Theirs at once, paid for at the clinic. */
export async function requestMyPackageAction(packageId: string, branchId: string) {
  return done(await api.post("my/packages", { packageId, branchId }), HOME);
}
