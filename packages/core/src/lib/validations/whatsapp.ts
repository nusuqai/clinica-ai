import { z } from "zod";
import { AppointmentTemplatePurpose } from "@prisma/client";
import {
  APPOINTMENT_TOKENS,
  CUSTOM_TEMPLATE_MAX_LENGTH,
  unknownCustomTokens,
} from "../appointment-templates";

// What the API takes for a clinic's WhatsApp numbers and automatic messages.

const INVALID = "بيانات غير صالحة";
const branchId = z.guid(INVALID).nullable();
/** Asks for a pairing code too, for linking without the QR. */
const phone = z.string(INVALID).max(30, "رقم الهاتف غير صحيح").optional();

/** `branchId` null or left out: a number of the whole clinic. */
export const newNumberSchema = z.object({ phone, branchId: branchId.optional() });
export const relinkNumberSchema = z.object({ phone });
export const numberBranchSchema = z.object({ branchId });
export const historySyncSchema = z.object({ mode: z.enum(["fresh", "resume"], INVALID) });

export const templatePurposeSchema = z.enum(AppointmentTemplatePurpose, INVALID);

const minutes = z
  .number(INVALID)
  .min(0, "المدة لا يمكن أن تكون سالبة")
  .max(366 * 1440, "المدة أطول من سنة")
  .transform(Math.round);
const sending = {
  enabled: z.boolean(INVALID),
  /** Before the visit: a day unless given. */
  leadMinutes: minutes.default(1440),
  /** After the visit: two hours unless given. */
  delayMinutes: minutes.default(120),
};

/** One of the clinic's approved Meta templates, and what fills each of its `{{n}}`. */
export const templateBindingSchema = z.object({
  templateName: z.string(INVALID).min(1, "اختر قالباً معتمداً.").max(512, INVALID),
  languageCode: z.string(INVALID).min(1, INVALID).max(20, INVALID),
  variableMap: z.array(z.enum(APPOINTMENT_TOKENS, "أحد الحقول المختارة غير صالح"), INVALID),
  ...sending,
});
/** As a form has it; the schema checks each field's name. */
export type TemplateBindingInput = Omit<z.input<typeof templateBindingSchema>, "variableMap"> & {
  variableMap: string[];
};

/** The clinic's own text, with fields like `{{patient_name}}`. */
export const customTemplateSchema = z.object({
  bodyText: z
    .string(INVALID)
    .trim()
    .min(1, "نص الرسالة مطلوب.")
    .max(CUSTOM_TEMPLATE_MAX_LENGTH, `النص أطول من ${CUSTOM_TEMPLATE_MAX_LENGTH} حرفاً.`)
    .superRefine((text, issues) => {
      const unknown = unknownCustomTokens(text);
      if (!unknown.length) return;
      const names = unknown.map((t) => `{{${t}}}`).join("، ");
      issues.addIssue({ code: "custom", message: `حقول غير معروفة: ${names}` });
    }),
  ...sending,
});
export type CustomTemplateInput = z.input<typeof customTemplateSchema>;
