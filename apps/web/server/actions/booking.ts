"use server";

import { api, dataOrThrow, route } from "@/lib/api";
import type { PreviewBookingInput } from "@clinica/core/lib/validations/booking";
import type { BookableService, BookingPreview } from "@clinica/core/server/services/bookingOptions";

// Choosing services in the booking screen, for the patient and for the team booking for one:
// apps/api/src/modules/appointments/booking-options.controller.ts.

/** What a doctor can be booked for. */
export async function getBookableServicesAction(doctorId: string) {
  return dataOrThrow(await api.get<BookableService[]>(route`booking/doctors/${doctorId}/services`));
}

/** The price of the chosen services on that slot or day, as the booking will save it. */
export async function previewBookingAction(
  input: PreviewBookingInput
): Promise<({ ok: true } & BookingPreview) | { ok: false; error: string }> {
  const res = await api.post<BookingPreview>("booking/preview", input);
  return res.ok ? { ok: true, ...res.data } : { ok: false, error: res.error };
}
