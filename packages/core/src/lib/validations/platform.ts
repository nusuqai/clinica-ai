import { z } from "zod";
import { DayOfWeek } from "@prisma/client";

// Forms on the platform console (/platform).

const email = z
  .string()
  .trim()
  .min(1, "أدخل البريد الإلكتروني.")
  .pipe(z.email("أدخل بريداً إلكترونياً صحيحاً."));

/** Empty, or a full URL. */
const optionalUrl = z
  .string()
  .trim()
  .pipe(z.union([z.literal(""), z.url("أدخل رابطاً صحيحاً يبدأ بـ https://")]));

/** Empty, or a hex colour like #0B1F3A. */
const optionalColor = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v),
    "لون غير صالح، مثال: #0B1F3A"
  );

/** The clinic site's theme colours; empty falls back to the logo's or the default theme. */
const brandColors = {
  primaryColor: optionalColor,
  accentColor: optionalColor,
};

/**
 * A clinic's slug is its subdomain: lowercase a-z, digits and inner hyphens.
 * Empty is allowed — the server then derives one from the clinic name.
 */
const optionalSlug = z
  .string()
  .trim()
  .toLowerCase()
  .refine(
    (v) => v === "" || /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(v),
    "حروف إنجليزية صغيرة وأرقام وشرطات فقط، دون شرطة في البداية أو النهاية."
  );

export const createClinicSchema = z.object({
  name: z.string().trim().min(1, "اسم العيادة مطلوب."),
  slug: optionalSlug,
  logoUrl: optionalUrl,
  ...brandColors,
  adminName: z.string().trim().min(1, "أدخل اسم مدير العيادة."),
  adminEmail: email,
  adminPhone: z.string().trim(),
  kind: z.enum(["CENTER", "SOLO_DOCTOR"]),
});
export type CreateClinicValues = z.infer<typeof createClinicSchema>;
/** `requestId`: the pending request this approves. */
export const newClinicSchema = createClinicSchema.extend({
  requestId: z.guid("الطلب غير موجود").nullish(),
});

/** The clinic's basics, as the platform console's Info tab edits them. */
export const updateClinicSchema = z.object({
  name: z.string().trim().min(1, "اسم العيادة مطلوب."),
  description: z.string().trim().max(2000, "الوصف طويل جداً (2000 حرف كحد أقصى)."),
  logoUrl: optionalUrl,
  ...brandColors,
});
export type UpdateClinicValues = z.infer<typeof updateClinicSchema>;
export const clinicPatchSchema = updateClinicSchema
  .extend({ isActive: z.boolean("بيانات غير صالحة") })
  .partial();
export type ClinicPatchInput = z.input<typeof clinicPatchSchema>;

export const clinicKindSchema = z.object({
  kind: z.enum(["CENTER", "SOLO_DOCTOR"], "نوع العيادة غير صالح"),
});

/** A logo about to be uploaded. `clinicId` is left out while creating the clinic. */
export const logoFileSchema = z.object({
  clinicId: z.guid("بيانات غير صالحة").nullish(),
  mimeType: z.string("بيانات غير صالحة"),
  size: z.number("بيانات غير صالحة").int("بيانات غير صالحة").min(1, "الملف فارغ"),
});
export type LogoFileInput = z.input<typeof logoFileSchema>;

/** A manager or staff member created straight from the platform console: the login works
 *  with this email and password at once, and nothing is emailed. */
export const createClinicMemberSchema = z
  .object({
    fullName: z.string().trim().min(2, "أدخل الاسم."),
    email,
    password: z
      .string()
      .min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل.")
      .max(72, "كلمة المرور طويلة جداً (72 حرفاً كحد أقصى)."),
    kind: z.enum(["admin", "staff"]),
    /** Staff: the clinic role they hold. */
    roleId: z.string(),
    /** Staff: every branch, or only `branchIds`. */
    allBranches: z.boolean(),
    branchIds: z.array(z.string()),
  })
  .superRefine((v, ctx) => {
    if (v.kind !== "staff") return;
    if (!v.roleId) ctx.addIssue({ code: "custom", path: ["roleId"], message: "اختر الدور." });
    if (!v.allBranches && v.branchIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["branchIds"],
        message: "اختر فرعاً واحداً على الأقل.",
      });
    }
  });
export type CreateClinicMemberValues = z.infer<typeof createClinicMemberSchema>;

/** The clinic's AI instructions (ClinicAiProfile): five optional free-text fields. */
export const clinicAiProfileSchema = z.object({
  about: z.string(),
  rules: z.string(),
  restrictions: z.string(),
  workflow: z.string(),
  specialCases: z.string(),
});
export type ClinicAiProfileValues = z.infer<typeof clinicAiProfileSchema>;

/** A clinic knowledge document; mirrors the server's checks in server/services/knowledge.ts. */
export const knowledgeDocSchema = z.object({
  title: z.string().trim().min(1, "العنوان مطلوب."),
  slug: z
    .string()
    .trim()
    .min(1, "المعرّف (slug) مطلوب.")
    .regex(/[a-z0-9]/i, "يجب أن يحتوي المعرّف على أحرف إنجليزية أو أرقام."),
  summary: z.string().trim().min(1, "الوصف المختصر مطلوب."),
  content: z.string().refine((v) => v.trim().length > 0, "المحتوى مطلوب."),
  isActive: z.boolean(),
});
export type KnowledgeDocValues = z.infer<typeof knowledgeDocSchema>;

/** In one go; the balance is a 32-bit number. */
const MAX_UNITS = 10_000_000;

/** One field of the credits panel: a whole number of AI units, sent as a string. */
export function unitsSchema(kind: "positive" | "signed" | "nonNegative") {
  const check = {
    positive: (n: number) => n > 0,
    signed: (n: number) => n !== 0,
    nonNegative: (n: number) => n >= 0,
  }[kind];
  const message = {
    positive: "أدخل عدداً صحيحاً أكبر من صفر.",
    signed: "أدخل عدداً صحيحاً موجباً أو سالباً (مثال: 500 أو \u200E-200).",
    nonNegative: "أدخل عدداً صحيحاً (0 أو أكثر).",
  }[kind];
  return z.object({
    units: z
      .string()
      .trim()
      .refine((v) => /^-?\d+$/.test(v) && check(Number(v)), message)
      .refine((v) => Math.abs(Number(v)) <= MAX_UNITS, "العدد كبير جداً."),
  });
}
export type UnitsValues = { units: string };

/** What one billed action costs, in units: 0.5 is half a unit. */
const unitPrice = z
  .string("بيانات غير صالحة")
  .trim()
  .regex(
    /^\d{1,4}(\.\d{1,2})?$/,
    "السعر رقم موجب أو صفر، بحد أقصى رقمين بعد العلامة العشرية (مثل 0.5)."
  )
  .transform(Number);
export const unitPricesSchema = z.object({
  reply: unitPrice,
  staffReply: unitPrice,
  campaign: unitPrice,
});

const metaId = (what: string) =>
  z.string().trim().min(1, `أدخل ${what}.`).regex(/^\d+$/, `${what} أرقام فقط.`);

/** A clinic's AI employee. The rules between its fields (hours that overlap, caps) are in
 *  server/services/aiAgents.ts. */
const cap = z.number("الحد اليومي يجب أن يكون رقماً صحيحاً").nullish();
export const aiAgentSchema = z.object({
  name: z.string("اسم الموظف مطلوب"),
  jobTitle: z.string("بيانات غير صالحة").nullish(),
  persona: z.string("بيانات غير صالحة").nullish(),
  isActive: z.boolean("بيانات غير صالحة"),
  alwaysOn: z.boolean("بيانات غير صالحة"),
  hours: z.array(
    z.object({
      dayOfWeek: z.enum(DayOfWeek, "بيانات غير صالحة"),
      startTime: z.string("أوقات الدوام غير صحيحة"),
      endTime: z.string("أوقات الدوام غير صحيحة"),
    }),
    "بيانات غير صالحة"
  ),
  dailyUnitCap: cap,
  dailyUnitCapPerConversation: cap,
  /** Which chats it answers: see server/services/agentRouting.ts. */
  scope: z.string("بيانات غير صالحة"),
  branchAccess: z.string("بيانات غير صالحة"),
  instructions: z
    .object({
      about: z.string("بيانات غير صالحة"),
      rules: z.string("بيانات غير صالحة"),
      restrictions: z.string("بيانات غير صالحة"),
      workflow: z.string("بيانات غير صالحة"),
      specialCases: z.string("بيانات غير صالحة"),
    })
    .partial(),
  numberIds: z.array(z.guid("بيانات غير صالحة"), "بيانات غير صالحة").optional(),
  branchIds: z.array(z.guid("بيانات غير صالحة"), "بيانات غير صالحة").optional(),
});

/** Meta Cloud API connection. The token may be left blank once one is saved. */
export function whatsappConnectionSchema(hasToken: boolean) {
  return z.object({
    phoneNumberId: metaId("Phone Number ID"),
    wabaId: metaId("WABA ID"),
    accessToken: hasToken
      ? z.string().trim()
      : z.string().trim().min(1, "أدخل رمز الوصول (Access Token)."),
  });
}
export type WhatsappConnectionValues = z.infer<ReturnType<typeof whatsappConnectionSchema>>;

/** A WhatsApp message template submitted to Meta for approval. */
export const createTemplateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "أدخل اسم القالب.")
    .regex(/^[a-z0-9_]+$/, "أحرف إنجليزية صغيرة وأرقام وشرطة سفلية (_) فقط."),
  category: z.enum(["UTILITY", "MARKETING", "AUTHENTICATION"]),
  language: z.string().min(1),
  headerText: z.string().trim(),
  bodyText: z.string().trim().min(1, "أدخل نص الرسالة."),
  footerText: z.string().trim(),
  /** One example per {{n}} variable in the body — Meta requires them for review. */
  examples: z.array(z.string().trim().min(1, "أدخل قيمة توضيحية.")),
  buttons: z.array(
    z
      .object({
        type: z.enum(["QUICK_REPLY", "URL", "PHONE_NUMBER"]),
        text: z.string().trim().min(1, "أدخل نص الزر.").max(25, "25 حرفاً كحد أقصى."),
        url: z.string().trim(),
        phoneNumber: z.string().trim(),
      })
      .superRefine((b, ctx) => {
        if (b.type === "URL" && !z.url().safeParse(b.url).success)
          ctx.addIssue({ code: "custom", path: ["url"], message: "أدخل رابطاً صحيحاً." });
        if (b.type === "PHONE_NUMBER" && !/^\+?\d{8,15}$/.test(b.phoneNumber))
          ctx.addIssue({
            code: "custom",
            path: ["phoneNumber"],
            message: "أدخل رقماً دولياً، مثال: +201234567890",
          });
      })
  ),
});
export type CreateTemplateValues = z.infer<typeof createTemplateSchema>;

/** Test-send an approved template to one number. */
export const sendTemplateSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "أدخل رقم الهاتف.")
    .regex(/^\d{8,15}$/, "أرقام فقط مع رمز الدولة، بدون + أو مسافات."),
  variables: z.array(z.string().trim().min(1, "أدخل قيمة هذا المتغيّر.")),
});
export type SendTemplateValues = z.infer<typeof sendTemplateSchema>;
export const sendNamedTemplateSchema = sendTemplateSchema.extend({
  name: z.string().min(1),
  language: z.string().min(1),
});
