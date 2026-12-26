import { z } from "zod";
import { PHONE_EXAMPLE, isValidPhone, normalizePhone } from "../phone";

// Shared by the auth forms (react-hook-form + zodResolver) and the API
// (apps/api/src/modules/auth/auth.controller.ts), so the browser and the server enforce the same rules.

const email = z
  .string()
  .trim()
  .min(1, "أدخل بريدك الإلكتروني.")
  .pipe(z.email("أدخل بريداً إلكترونياً صحيحاً."));

// bcrypt reads no further than 72 bytes (36 Arabic letters).
const BCRYPT_BYTES = 72;
const newPassword = (min: number, message: string) =>
  z
    .string()
    .min(min, message)
    .refine((v) => new TextEncoder().encode(v).length <= BCRYPT_BYTES, "كلمة المرور طويلة جداً.");

const requiredPassword = z.string().min(1, "أدخل كلمة المرور.");

export const loginSchema = z.object({
  email,
  password: requiredPassword,
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(1, "أدخل اسمك الكامل."),
    // Stored normalized so it matches the WhatsApp number (wa_id) exactly.
    phone: z
      .string()
      .transform(normalizePhone)
      .refine(
        isValidPhone,
        `أدخل رقم الهاتف بالصيغة الدولية بدون علامة (+) وبدون صفر في البداية: بادئة الدولة ثم الرقم، مثال: ${PHONE_EXAMPLE}`
      ),
    email,
    password: newPassword(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل."),
    confirmPassword: z.string().min(1, "أعد إدخال كلمة المرور."),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "كلمتا المرور غير متطابقتين.",
    path: ["confirmPassword"],
  });
export type RegisterInput = z.input<typeof registerSchema>;

export const OTP_LENGTH = 6;

export const verifyOtpSchema = z.object({
  email,
  token: z
    .string()
    .trim()
    .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), `أدخل الرمز المكوّن من ${OTP_LENGTH} أرقام.`),
});
export type VerifyOtpValues = z.infer<typeof verifyOtpSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const setPasswordSchema = z
  .object({
    password: newPassword(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل."),
    confirmPassword: z.string().min(1, "أعد إدخال كلمة المرور."),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "كلمتا المرور غير متطابقتين.",
    path: ["confirmPassword"],
  });
export type SetPasswordValues = z.infer<typeof setPasswordSchema>;

/** The secret from an emailed link. */
export const tokenSchema = z.object({ token: z.string().min(1).max(200) });
export const linkSchema = tokenSchema.extend({ kind: z.enum(["PASSWORD", "EMAIL_CHANGE"]) });
export const signupEmailSchema = z.object({ email: z.string("بيانات غير صالحة").max(320) });

/** First validation message, for server actions that return a single `{ error }`. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "بيانات غير صالحة.";
}
