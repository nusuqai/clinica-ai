import { z } from "zod";
import { OperationStatus } from "@prisma/client";

// What the API takes for operation cases. In an edit, a field left out stays as it is and
// null clears it.

const INVALID = "بيانات غير صالحة";
const optText = (max: number) =>
  z
    .string(INVALID)
    .trim()
    .max(max, "النص طويل جداً")
    .transform((v) => v || null)
    .nullish();
const id = z.guid(INVALID);
const optId = z.union([id, z.literal("").transform(() => null)], INVALID).nullish();
const optMoney = z
  .number(INVALID)
  .min(0, "قيمة غير صالحة")
  .max(10_000_000, "قيمة كبيرة جداً")
  .nullish();
const minutes = z
  .number(INVALID)
  .int(INVALID)
  .min(5, "المدة 5 دقائق على الأقل")
  .max(1440, "المدة أكثر من يوم");
const optMinutes = minutes.nullish();

const caseFields = {
  serviceId: optId,
  name: optText(200),
  doctorId: optId,
  branchId: optId,
  hospitalName: optText(200),
  price: optMoney,
  notes: optText(5000),
  coordinatorId: optId,
};

export const newOperationSchema = z.object({ patientId: id, ...caseFields });
export const operationPatchSchema = z.object({
  ...caseFields,
  durationMin: optMinutes,
  anesthesia: optText(200),
  preOpInstructions: optText(5000),
  postOpInstructions: optText(5000),
  consentSigned: z.boolean(INVALID).optional(),
  blockSchedule: z.boolean(INVALID).optional(),
});

const date = z.iso.date("اختر التاريخ");
const startTime = z.string("اختر الوقت").regex(/^([01]\d|2[0-3]):[0-5]\d$/, "اختر الوقت");
export const operationTimeSchema = z.object({ date, startTime, durationMin: optMinutes });
/** The same, from a URL. */
export const operationTimeQuerySchema = z.object({
  date,
  startTime,
  durationMin: z.coerce.number(INVALID).pipe(minutes).optional(),
});

export const operationStatusSchema = z.object({
  status: z.enum(OperationStatus, "حالة غير صالحة"),
  reason: optText(500),
});
export const checklistItemsSchema = z.object({
  labels: z.array(z.string(INVALID), INVALID).max(60, "القائمة طويلة جداً"),
});
export const checklistDoneSchema = z.object({ done: z.boolean(INVALID) });

export const operationPaymentSchema = z.object({
  amount: z.number("أدخل المبلغ").min(0.01, "أدخل المبلغ").max(10_000_000, "مبلغ كبير جداً"),
  method: optText(60),
  note: optText(500),
  /** Noon, so that the day is the same wherever it is read. */
  paidAt: z.iso
    .date(INVALID)
    .transform((day) => new Date(`${day}T12:00:00Z`))
    .nullish(),
});

const kind = z.enum(["details", "preop", "postop", "custom"], "نوع غير صالح");
export const operationMessageQuerySchema = z.object({ kind });
export const operationMessageSchema = z.object({ kind, text: optText(4000) });

export type NewOperationInput = z.input<typeof newOperationSchema>;
export type OperationPatchInput = z.input<typeof operationPatchSchema>;
export type OperationTimeInput = z.input<typeof operationTimeSchema>;
export type OperationPaymentInput = z.input<typeof operationPaymentSchema>;
