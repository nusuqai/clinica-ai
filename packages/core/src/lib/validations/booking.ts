import { z } from "zod";

// What the API takes for choosing services and times, and for a patient's own requests.

const INVALID = "بيانات غير صالحة";
const id = z.guid(INVALID);
export const day = z.iso.date("صيغة التاريخ غير صحيحة");

/** The services booked (left out or empty: the doctor's كشف). */
export const bookingItemsSchema = z
  .array(
    z.object({
      serviceId: id,
      quantity: z.number(INVALID).nullish(),
      patientPackageId: id.nullish(),
    }),
    INVALID
  )
  .max(20, INVALID);
export const bookingNotesSchema = z.string(INVALID).trim().max(2000, "النص طويل جدًا");

/** `?serviceIds=a,b`: only times that fit all of them. */
export const visitQuerySchema = z.object({
  serviceIds: z
    .string(INVALID)
    .transform((v) => v.split(",").filter(Boolean))
    .pipe(z.array(id).max(20, INVALID))
    .optional(),
});
export const visitDayQuerySchema = visitQuerySchema.extend({ date: day });

export const previewBookingSchema = z.object({
  doctorId: id,
  /** A day of fixed times: the slot. Any other day: `date`. */
  slotId: id.nullish(),
  date: day.nullish(),
  items: bookingItemsSchema.min(1, "اختر خدمة واحدة على الأقل"),
  /** The team booking for a patient: whose packages may pay. */
  patientId: id.nullish(),
});
export type PreviewBookingInput = z.input<typeof previewBookingSchema>;

/** A patient booking for themselves: a slot, or a day of a doctor. */
export const bookOwnSchema = z.union(
  [
    z.object({
      slotId: id,
      notes: bookingNotesSchema.optional(),
      items: bookingItemsSchema.optional(),
    }),
    z.object({
      doctorId: id,
      date: day,
      notes: bookingNotesSchema.optional(),
      items: bookingItemsSchema.optional(),
    }),
  ],
  INVALID
);
export type BookOwnInput = z.output<typeof bookOwnSchema>;

export const requestPackageSchema = z.object({ packageId: id, branchId: id });

/** Question id → answer; each is checked against its question. */
export const healthAnswersSchema = z.object({
  answers: z.record(z.guid(), z.unknown(), INVALID),
});
