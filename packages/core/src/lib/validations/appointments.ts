import { z } from "zod";
import { AppointmentStatus } from "@prisma/client";

// What the API takes for the clinic's appointments.

const INVALID = "بيانات غير صالحة";
const id = z.guid(INVALID);
const time = z.string(INVALID).max(10, INVALID).nullable();
const day = z.iso.date("صيغة التاريخ غير صحيحة");

/** The day of a schedule or a queue ("YYYY-MM-DD"). */
export const dayQuerySchema = z.object({ date: day });

/** Filters a page keeps in its URL: one that isn't well formed is ignored by the query. */
export const appointmentQuerySchema = z.object({
  status: z.enum(AppointmentStatus, INVALID).optional(),
  doctorId: z.string(INVALID).optional(),
  branchId: z.string(INVALID).optional(),
  patientQuery: z.string(INVALID).optional(),
  date: z.string(INVALID).optional(),
  page: z.coerce.number(INVALID).optional(),
  /** Instead of `page`: the rows after the first `offset`, for lists edited in place. */
  offset: z.coerce.number(INVALID).optional(),
});

export const statusSchema = z.object({
  status: z.enum(AppointmentStatus, INVALID),
  cancellationReason: z.string(INVALID).trim().max(1000, "النص طويل جدًا").optional(),
});
/** "HH:MM", or null to clear it. */
export const appointmentTimeSchema = z.object({ time });
export const itemPriceSchema = z.object({ price: z.number("أدخل سعراً صحيحاً") });
export const moveSchema = z.object({ date: day, time, branchId: id.nullish() });

/** Booking for a patient on the phone or at the desk. */
export const bookOnBehalfSchema = z.object({
  /** An existing patient of the clinic, or a new one by phone. */
  patient: z.union(
    [z.object({ id }), z.object({ fullName: z.string(), phone: z.string() })],
    INVALID
  ),
  doctorId: id,
  /** A day of fixed times: the slot. Any other day: omit it and send `date`. */
  slotId: id.optional(),
  date: day.optional(),
  notes: z.string(INVALID).trim().max(2000, "النص طويل جدًا").optional(),
  /** The services booked (default: the doctor's كشف). */
  items: z
    .array(
      z.object({
        serviceId: id,
        quantity: z.number(INVALID).nullish(),
        patientPackageId: id.nullish(),
      }),
      INVALID
    )
    .max(20, INVALID)
    .optional(),
  /** Day-only day: the exact time already agreed with the patient ("HH:MM"). */
  scheduledTime: time.optional(),
});
export type BookOnBehalfValues = z.input<typeof bookOnBehalfSchema>;

/** A doctor's own notes on their visit; empty clears them. */
export const doctorNotesSchema = z.object({
  notes: z.string(INVALID).trim().max(5000, "النص طويل جدًا"),
});

const quantity = z.number(INVALID).int(INVALID).min(0, INVALID).max(10_000_000, INVALID).nullish();
const price = z.number(INVALID).min(0, INVALID).max(99_999_999, INVALID).nullish();
/** Finishing a visit with what was done in it (`completeVisit`). */
export const completeVisitSchema = z.object({
  lines: z
    .array(
      z.object({
        itemId: id,
        remove: z.boolean(INVALID).optional(),
        finalQuantity: quantity,
        finalPrice: price,
        preCheckDecision: z.enum(["APPROVED", "DECLINED"], INVALID).nullish(),
        preCheckNote: z.string(INVALID).trim().max(500, "النص طويل جدًا").nullish(),
      }),
      INVALID
    )
    .max(50, INVALID),
  add: z
    .array(
      z.object({
        serviceId: id,
        quantity: z.number(INVALID).int(INVALID).min(1, INVALID).nullish(),
        patientPackageId: id.nullish(),
        finalQuantity: quantity,
        finalPrice: price,
      }),
      INVALID
    )
    .max(20, INVALID),
  /** Unpaid packages to mark as paid. */
  confirmPaymentFor: z.array(id, INVALID).max(20, INVALID),
});
export type CompleteVisitValues = z.input<typeof completeVisitSchema>;
