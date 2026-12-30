import { CampaignRecipientStatus, WhatsappProvider } from "@prisma/client";
import { z } from "zod";

const INVALID = "بيانات غير صالحة";
const id = z.guid(INVALID);
const flag = z.boolean(INVALID);
/** A number field left empty arrives as null. What is allowed is said, with every other
 *  problem of the form, by `validateDraft`. */
const count = z
  .number(INVALID)
  .nullable()
  .transform((v) => Math.round(v ?? 0));

export const campaignDraftSchema = z.object({
  name: z.string(INVALID).max(200, "اسم الحملة طويل جداً"),
  provider: z.enum(WhatsappProvider, INVALID),
  /** Who gets it from each number: contacts picked, and phones pasted. */
  lists: z.array(
    z.object({
      whatsappConfigId: id,
      conversationIds: z.array(id, INVALID).max(20_000, "عدد المستلمين كبير جداً"),
      pastedText: z.string(INVALID).max(500_000, "الأرقام الملصقة كثيرة جداً"),
    }),
    INVALID
  ),
  texts: z.array(z.string(INVALID), INVALID),
  media: z
    .object({
      path: z.string(INVALID),
      kind: z.enum(["image", "video", "document"], INVALID),
      mime: z.string(INVALID),
      name: z.string(INVALID).nullable(),
    })
    .nullable(),
  template: z
    .object({
      name: z.string(INVALID),
      language: z.string(INVALID),
      category: z.string(INVALID),
      body: z.string(INVALID),
      values: z.array(z.string(INVALID), INVALID),
    })
    .nullable(),
  gapMinSec: count,
  gapMaxSec: count,
  dailyCap: count,
  hoursEnabled: flag,
  hoursStart: z.string(INVALID),
  hoursEnd: z.string(INVALID),
  cooldownDays: count,
  attributionDays: count,
  appendOptOutLine: flag,
  includeOptedOut: flag,
  /** Null: start now. */
  scheduledAt: z.iso
    .datetime({ offset: true, error: "موعد الجدولة غير صحيح" })
    .nullable()
    .transform((v) => (v ? new Date(v) : null)),
});
export type CampaignDraftValues = z.input<typeof campaignDraftSchema>;
export type CampaignDraftInput = z.output<typeof campaignDraftSchema>;

export const campaignMediaSchema = z.object({
  mimeType: z
    .string(INVALID)
    .regex(/^(image\/|video\/|application\/pdf$)/i, "المرفق يجب أن يكون صورة أو فيديو أو ملف PDF"),
  size: z.number(INVALID).int().positive("الملف فارغ"),
});

export const moveRecipientsSchema = z.object({ toConfigId: id });

/** The recipients table. From its own filters: an unknown one is no filter. */
export const recipientFiltersSchema = z.object({
  status: z.enum(CampaignRecipientStatus).optional().catch(undefined),
  whatsappConfigId: z.guid().optional().catch(undefined),
  query: z.string(INVALID).optional(),
  /** From 0. */
  page: z.coerce.number().int().min(0).optional().catch(undefined),
});
export type RecipientFilters = z.output<typeof recipientFiltersSchema>;

export const optOutsSchema = z.object({ text: z.string(INVALID).max(500_000, "النص طويل جدًا") });
/** A phone, or the chat id of a hidden number: too free-form for a path. */
export const optOutAddressSchema = z.object({ address: z.string(INVALID).min(1, INVALID) });
