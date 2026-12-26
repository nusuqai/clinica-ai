import { z } from "zod";
import { ProcedureKind } from "@prisma/client";

// The clinical record form (doctor's and admin's record modals), and what the API takes.

const INVALID = "بيانات غير صالحة";
const text = z.string(INVALID).trim().max(10_000, "النص طويل جداً");

const optionalNumber = (message: string, pattern: RegExp) =>
  z
    .string(INVALID)
    .trim()
    .refine((v) => v === "" || pattern.test(v), message);

export const recordFormSchema = z
  .object({
    visitDate: z.iso.date("حدّد تاريخ الزيارة."),
    followUpDate: z.union([z.literal(""), z.iso.date()], "تاريخ المتابعة غير صالح"),
    chiefComplaint: text,
    diagnosis: text,
    clinicalNotes: text,
    // Rows left without a name / drug are dropped by the server.
    procedures: z
      .array(
        z.object({
          kind: z.enum(ProcedureKind, INVALID),
          name: text,
          cost: optionalNumber("أدخل رقماً، مثال: 150 أو 99.5", /^\d{1,8}(\.\d+)?$/),
          note: text,
        }),
        INVALID
      )
      .max(100, INVALID),
    prescriptions: z
      .array(
        z.object({
          drugName: text,
          dose: text,
          frequency: text,
          durationDays: optionalNumber("أدخل عدد الأيام.", /^\d{1,4}$/),
          instructions: text,
        }),
        INVALID
      )
      .max(100, INVALID),
  })
  .refine((v) => !v.followUpDate || v.followUpDate >= v.visitDate, {
    message: "موعد المتابعة يجب ألا يسبق تاريخ الزيارة.",
    path: ["followUpDate"],
  });
export type RecordFormValues = z.infer<typeof recordFormSchema>;
