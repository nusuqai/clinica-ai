import { z } from "zod";
import { DayOfWeek, PhoneType, SocialPlatform } from "@prisma/client";
import { normalizeHHMM } from "../availability/modes";
import { isValidPhone, normalizePhone, PHONE_EXAMPLE } from "../phone";

// Schemas for the clinic-admin forms (react-hook-form + zodResolver).

export const specialtySchema = z.object({
  name: z.string().trim().min(1, "أدخل اسم التخصص."),
});
export type SpecialtyValues = z.infer<typeof specialtySchema>;

/** Empty, or a full URL. */
const optionalUrl = z
  .string()
  .trim()
  .pipe(
    z.union([
      z.literal(""),
      // Shown as a link on the clinic's site, so nothing but a web address.
      z.url({ protocol: /^https?$/, error: "أدخل رابطاً صحيحاً يبدأ بـ https://" }),
    ])
  );

/** One row of a branch's / the clinic's phone list. Rows left without a number are dropped on save. */
export const phoneRowSchema = z.object({
  type: z.enum(PhoneType),
  number: z.string().trim(),
  label: z.string().trim(),
  isPrimary: z.boolean(),
});
export type PhoneRowValues = z.infer<typeof phoneRowSchema>;

const branchDaySchema = z.object({
  mode: z.enum(["unset", "open", "closed"]),
  openTime: z.string(),
  closeTime: z.string(),
});

export const branchFormSchema = z.object({
  name: z.string().trim().min(1, "اسم الفرع مطلوب."),
  address: z.string().trim(),
  mapsUrl: optionalUrl,
  latitude: z.string(),
  longitude: z.string(),
  hasParking: z.boolean(),
  parkingInfo: z.string().trim(),
  nearestLandmark: z.string().trim(),
  directions: z.string().trim(),
  phones: z.array(phoneRowSchema),
  hours: z.record(z.enum(DayOfWeek), branchDaySchema),
});
export type BranchFormValues = z.infer<typeof branchFormSchema>;
export type BranchDayMode = BranchFormValues["hours"][DayOfWeek]["mode"];

// ─── What the API takes for them ─────────────────────────────────────────────

const INVALID = "بيانات غير صالحة";
const optionalText = z.string(INVALID).trim().nullable();
const phoneInput = z.object({
  type: z.enum(PhoneType, INVALID),
  number: z.string(INVALID).trim().min(1, INVALID),
  label: optionalText,
  isPrimary: z.boolean(INVALID),
});
const hour = z
  .string(INVALID)
  .nullable()
  .transform((v, ctx) => {
    if (!v) return null;
    const time = normalizeHHMM(v);
    if (!time) ctx.addIssue({ code: "custom", message: "صيغة الوقت غير صحيحة (مثال: 14:30)" });
    return time;
  });
const coordinate = (max: number) =>
  z
    .number("إحداثيات الموقع غير صحيحة")
    .min(-max, "إحداثيات الموقع غير صحيحة")
    .max(max, "إحداثيات الموقع غير صحيحة")
    .nullable();

/** A branch's details. Which branch is the main one is a route of its own. */
export const branchInputSchema = z.object({
  name: z.string("اسم الفرع مطلوب.").trim().min(1, "اسم الفرع مطلوب."),
  address: optionalText,
  mapsUrl: optionalUrl.nullable(),
  latitude: coordinate(90),
  longitude: coordinate(180),
  hasParking: z.boolean(INVALID),
  parkingInfo: optionalText,
  nearestLandmark: optionalText,
  directions: optionalText,
  phones: z.array(phoneInput, INVALID).max(50, INVALID),
  hours: z
    .array(
      z.object({
        dayOfWeek: z.enum(DayOfWeek, INVALID),
        isClosed: z.boolean(INVALID),
        openTime: hour,
        closeTime: hour,
      }),
      INVALID
    )
    .max(7, INVALID),
});
export type BranchInput = z.input<typeof branchInputSchema>;

export const clinicInfoInputSchema = z.object({
  name: z.string("أدخل اسم العيادة.").trim().min(1, "أدخل اسم العيادة."),
  description: optionalText,
  phones: z.array(phoneInput, INVALID).max(50, INVALID),
  socials: z
    .array(z.object({ platform: z.enum(SocialPlatform, INVALID), url: optionalUrl }), INVALID)
    .max(50, INVALID),
});
export type ClinicInfoInput = z.input<typeof clinicInfoInputSchema>;

export const clinicInfoSchema = z.object({
  name: z.string().trim().min(1, "أدخل اسم العيادة."),
  description: z.string().trim(),
  phones: z.array(phoneRowSchema),
  socials: z.array(z.object({ platform: z.enum(SocialPlatform), url: optionalUrl })),
});
export type ClinicInfoValues = z.infer<typeof clinicInfoSchema>;

/** Empty, or a valid international number (normalized like the WhatsApp wa_id). */
const optionalPhone = z
  .string()
  .transform(normalizePhone)
  .refine(
    (v) => v === "" || isValidPhone(v),
    `رقم الهاتف غير صالح — بادئة الدولة ثم الرقم، مثال: ${PHONE_EXAMPLE}`
  );

export const patientProfileSchema = z.object({
  fullName: z.string().trim().min(1, "أدخل اسم المريض."),
  phone: optionalPhone,
});
export type PatientProfileInput = z.input<typeof patientProfileSchema>;

export const newPatientSchema = z.object({
  fullName: z.string().trim().min(1, "أدخل اسم المريض."),
  phone: z
    .string()
    .transform(normalizePhone)
    .refine(isValidPhone, `رقم الهاتف غير صالح — بادئة الدولة ثم الرقم، مثال: ${PHONE_EXAMPLE}`),
  // Optional, like a WhatsApp-created account; when given it turns on web login.
  email: z.union([
    z.literal(""),
    z.string().trim().pipe(z.email("أدخل بريداً إلكترونياً صحيحاً.")),
  ]),
});
export type NewPatientInput = z.input<typeof newPatientSchema>;

export const patientEmailSchema = z.object({
  // Optional, like a WhatsApp-created account; when given it turns on web login.
  email: z.union([
    z.literal(""),
    z.string().trim().pipe(z.email("أدخل بريداً إلكترونياً صحيحاً.")),
  ]),
});
export type PatientEmailValues = z.infer<typeof patientEmailSchema>;
