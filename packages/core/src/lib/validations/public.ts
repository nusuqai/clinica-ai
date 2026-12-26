import { z } from "zod";
import { PHONE_EXAMPLE, phoneFromChat } from "../phone";

// Forms on the public marketing site and the patient's own pages.

export const clinicRequestSchema = z.object({
  requesterName: z.string().trim().min(1, "أدخل اسمك."),
  requesterEmail: z
    .string()
    .trim()
    .min(1, "أدخل بريدك الإلكتروني.")
    .pipe(z.email("أدخل بريداً إلكترونياً صحيحاً.")),
  requestedClinicName: z.string().trim().min(1, "أدخل اسم العيادة."),
  requesterPhone: z.string().trim(),
  requestedSlug: z.string().trim(),
  note: z.string().trim(),
});
export type ClinicRequestValues = z.infer<typeof clinicRequestSchema>;

export const patientProfileSelfSchema = z.object({
  fullName: z.string().trim().min(1, "الاسم الكامل مطلوب."),
  /** Saved the way every lookup writes it (201…); the local 01… form is accepted. */
  phone: z
    .string()
    .trim()
    .transform((v) => (v ? phoneFromChat(v) : ""))
    .refine((v) => v !== null, `رقم الهاتف غير صالح، مثال: ${PHONE_EXAMPLE}`)
    .transform((v) => v ?? ""),
});
export type PatientProfileSelfValues = z.input<typeof patientProfileSelfSchema>;
