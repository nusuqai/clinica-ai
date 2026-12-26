import { z } from "zod";

const INVALID = "بيانات غير صالحة";

/** An empty text is allowed here: whether it is depends on the reply's image. */
export const quickReplySchema = z.object({
  title: z.string("العنوان مطلوب").trim().min(1, "العنوان مطلوب").max(80, "العنوان طويل جدًا"),
  content: z.string("نص الرد مطلوب").trim().max(4000, "النص طويل جدًا"),
  category: z
    .string(INVALID)
    .trim()
    .nullish()
    .transform((v) => v || null),
  /** A freshly uploaded image. */
  media: z
    .object({
      path: z.string(INVALID),
      mimeType: z.string(INVALID),
      width: z.number(INVALID).int().positive().optional(),
      height: z.number(INVALID).int().positive().optional(),
    })
    .nullish(),
  /** Drop the existing image (edit only). */
  removeMedia: z.boolean(INVALID).optional(),
});
export type QuickReplyValues = z.input<typeof quickReplySchema>;
export type QuickReplyInput = z.output<typeof quickReplySchema>;

export const quickReplyUploadSchema = z.object({
  mimeType: z.string(INVALID).regex(/^image\//i, "الصور فقط مدعومة"),
  size: z.number(INVALID).int().positive(INVALID),
});
