import { z } from "zod";
import { LABEL_COLOR_KEYS } from "../inbox-label-colors";

const INVALID = "بيانات غير صالحة";
const id = z.guid(INVALID);
const optionalId = id.nullish();
const visibility = z.enum(["PRIVATE", "CLINIC"], INVALID);
const text = (max: number, empty: string) =>
  z.string(empty).trim().min(1, empty).max(max, "النص طويل جدًا");
const optionalText = (max: number) =>
  z
    .string(INVALID)
    .trim()
    .max(max, "النص طويل جدًا")
    .nullish()
    .transform((v) => v || null);

export const conversationFiltersSchema = z.object({
  query: z.string(INVALID).optional(),
  channel: z.string(INVALID).optional(),
  show: z.string(INVALID).optional(),
  label: z.string(INVALID).optional(),
  branch: z.string(INVALID).optional(),
});
/** One page of a thread: the newest, or the one before a message already shown. */
export const messagePageSchema = z.object({
  beforeId: id.optional(),
  beforeAt: z.iso.datetime({ offset: true, error: INVALID }).optional(),
  whatsappConfigId: id.optional(),
});
/** Whose AI agent holds the chat; null: reception. */
export const routeSchema = z.object({ branchId: id.nullable() });

// ─── Tools around a conversation ─────────────────────────────────────────────

export const pinSchema = z.object({ pinned: z.boolean(INVALID) });
export const labelSchema = z.object({
  name: text(40, "اسم التصنيف مطلوب"),
  color: z.enum(LABEL_COLOR_KEYS, "لون غير صالح"),
});
export const labelIdsSchema = z.object({ labelIds: z.array(id, INVALID).max(200, INVALID) });
export const assigneeSchema = z.object({ assigneeId: id.nullable() });
export const escalateSchema = z.object({
  recipientId: id,
  messageId: optionalId,
  note: optionalText(1000),
});
export const reminderSchema = z.object({
  dueAt: z.iso.datetime({ offset: true, error: "وقت غير صالح" }).transform((v) => new Date(v)),
  note: optionalText(500),
  visibility,
});
export const internalNoteSchema = z.object({ content: text(4000, "الملاحظة فارغة") });
export const messageNoteSchema = z.object({ content: text(2000, "الملاحظة فارغة"), visibility });

export type LabelInput = z.output<typeof labelSchema>;
export type EscalateValues = z.input<typeof escalateSchema>;
export type EscalateInput = z.output<typeof escalateSchema>;
export type ReminderValues = z.input<typeof reminderSchema>;
export type ReminderInput = z.output<typeof reminderSchema>;
export type MessageNoteInput = z.output<typeof messageNoteSchema>;

// ─── Replies to the patient ──────────────────────────────────────────────────

const replyOptions = {
  /** The message this reply quotes. */
  replyToId: optionalId,
  /** The clinic number to send from; by default the one the patient last wrote to. */
  whatsappConfigId: optionalId,
};

export const textReplySchema = z.object({
  content: text(65_536, "الرسالة فارغة"),
  ...replyOptions,
});
export const mediaReplySchema = z.object({
  path: z.string(INVALID),
  mimeType: z.string(INVALID).min(1, INVALID),
  filename: z.string(INVALID).optional(),
  caption: z.string(INVALID).trim().optional(),
  width: z.number(INVALID).int().positive().optional(),
  height: z.number(INVALID).int().positive().optional(),
  ...replyOptions,
});
export const voiceReplySchema = z.object({
  path: z.string(INVALID),
  mimeType: z.string(INVALID).regex(/^audio\//i, INVALID),
  durationSec: z.number(INVALID).nonnegative().nullish(),
  ...replyOptions,
});
export const sendQuickReplySchema = z.object({ quickReplyId: id, ...replyOptions });
export const sendTemplateSchema = z.object({
  name: z.string(INVALID).min(1, INVALID),
  language: z.string(INVALID).min(1, INVALID),
  variables: z.array(z.string(INVALID), INVALID),
  /** The body with its variables filled in: what the thread shows. */
  renderedText: z.string(INVALID),
});
export const staffUploadSchema = z.object({
  mimeType: z.string(INVALID),
  size: z.number(INVALID).int().positive("الملف فارغ"),
  whatsappConfigId: optionalId,
});

export type TextReplyInput = z.output<typeof textReplySchema>;
export type MediaReplyInput = z.output<typeof mediaReplySchema>;
export type VoiceReplyInput = z.output<typeof voiceReplySchema>;
export type SendQuickReplyInput = z.output<typeof sendQuickReplySchema>;
export type SendTemplateInput = z.output<typeof sendTemplateSchema>;
export type StaffUploadInput = z.output<typeof staffUploadSchema>;
