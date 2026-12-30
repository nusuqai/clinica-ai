import "#server-only";
import { Channel, SenderType, type Conversation, type Prisma } from "@prisma/client";
import type {
  AgentMessageMetadata,
  MediaAttachmentMetadata,
  VoiceMessageMetadata,
} from "../../agent/types";
import type { ClinicContext } from "../../lib/auth-context";
import { canAccessMessage, inboxNumberScope, sendableNumberIds } from "../../lib/inbox-scope";
import { sendTemplateMessage } from "../../lib/meta/whatsapp";
import { getClinicWhatsappCredentials } from "../../lib/meta/whatsapp-config";
import { isWithinWhatsappWindow } from "../../lib/meta/window";
import { prisma } from "../../lib/prisma";
import {
  createPatientMediaUploadUrl,
  downloadPatientMedia,
  outboundMediaKind,
  PATIENT_MEDIA_MAX_BYTES,
  statPatientMedia,
  uploadPatientMedia,
  type UploadTarget,
} from "../../lib/storage";
import type {
  MediaReplyInput,
  SendQuickReplyInput,
  SendTemplateInput,
  StaffUploadInput,
  TextReplyInput,
  VoiceReplyInput,
} from "../../lib/validations/inbox";
import {
  hasServiceWindow,
  resolveWhatsappTransport,
  sendWhatsAppMedia,
  sendWhatsAppText,
  sendWhatsAppVoice,
  type WhatsAppAddress,
  type WhatsAppTransport,
} from "../../lib/whatsapp/transport";
import { err, ok, type Result } from "./_result";
import { routedBranchTag } from "./agentRouting";
import { resolveActiveSession } from "./agentSession";
import { chargeTranscription, isDuplicateChargeError } from "./aiCredit";
import { resolveMyEscalationAlerts } from "./inbox";
import { CONVERSATION_NOT_FOUND, findInboxConversation } from "./messages";
import { transcribeAudio } from "./transcription";

// What the team writes to a patient from the inbox. The message is saved first and then
// sent over WhatsApp, so one that couldn't be delivered stays in the thread and can be
// tried again.

export interface SentReply {
  messageId: string;
  createdAt: string;
  /** Saved, but WhatsApp didn't take it: offer a retry (`retryDelivery`). */
  whatsappSendFailed: boolean;
}

const WINDOW_CLOSED = err("انتهت نافذة الـ24 ساعة — أرسل قالبًا معتمدًا");
const UPLOAD_MISSING = err("لم يكتمل رفع الملف");
const FILE_TOO_BIG = err("حجم الملف أكبر من 100 ميجابايت");

/** A staff voice note's text until its transcript is ready. The inbox matches on it. */
export const STAFF_VOICE_PLACEHOLDER = "[رسالة صوتية من الفريق]";

// ─── Where a reply goes ──────────────────────────────────────────────────────

/** The contact's phone, or their WhatsApp id when a username hides it. Null when there
 *  is nobody to send to, as in a website chat. */
function whatsappRecipient(c: Conversation): WhatsAppAddress | null {
  if (c.channel !== Channel.WHATSAPP || (!c.whatsappPhone && !c.whatsappUserId)) return null;
  return { phone: c.whatsappPhone, userId: c.whatsappUserId };
}

/** The number to send from: the one picked, else the one the patient last wrote to,
 *  else the main one. Always one the sender may use: see `sendableNumberIds`. */
async function staffTransport(
  ctx: ClinicContext,
  conversationId: string,
  pickedConfigId?: string | null
): Promise<WhatsAppTransport | null> {
  return resolveWhatsappTransport(ctx.clinic.id, conversationId, {
    preferredConfigId: pickedConfigId,
    allowed: await sendableNumberIds(await inboxNumberScope(ctx), conversationId),
  });
}

/** Meta refuses free-form messages 24 hours after the patient's last one to that
 *  number. WhatsApp Web has no such window. */
async function windowClosed(
  conversationId: string,
  transport: WhatsAppTransport | null
): Promise<boolean> {
  if (!hasServiceWindow(transport?.provider ?? null)) return false;
  const last = await prisma.message.findFirst({
    where: {
      conversationId,
      senderType: SenderType.USER,
      ...(transport && { whatsappConfigId: transport.configId }),
    },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  return !isWithinWhatsappWindow(last?.createdAt ?? null);
}

interface Thread {
  conversation: Conversation;
  transport: WhatsAppTransport | null;
}

/** The conversation, if the caller may write a free-form message in it now. */
async function openThread(
  ctx: ClinicContext,
  conversationId: string,
  whatsappConfigId?: string | null
): Promise<Result<Thread>> {
  const conversation = await findInboxConversation(ctx, conversationId);
  if (!conversation) return CONVERSATION_NOT_FOUND;
  if (conversation.channel !== Channel.WHATSAPP) return ok({ conversation, transport: null });
  const transport = await staffTransport(ctx, conversationId, whatsappConfigId);
  if (await windowClosed(conversationId, transport)) return WINDOW_CLOSED;
  return ok({ conversation, transport });
}

// ─── Saving and sending ──────────────────────────────────────────────────────

interface NewReply {
  content: string;
  metadata?: AgentMessageMetadata;
  replyToId?: string | null;
  whatsappConfigId: string | null;
  whatsappMessageId?: string | null;
}

/** Stores a reply and settles what it answers: the conversation's open escalations, and
 *  those a colleague raised to this member. */
async function saveReply(ctx: ClinicContext, conversationId: string, reply: NewReply) {
  const clinicId = ctx.clinic.id;
  const me = ctx.user.id;
  const { metadata, ...columns } = reply;
  const message = await prisma.message.create({
    data: {
      ...columns,
      ...(metadata && { metadata: metadata as unknown as Prisma.InputJsonValue }),
      conversationId,
      clinicId,
      sessionId: await resolveActiveSession(conversationId, clinicId),
      branchId: await routedBranchTag(conversationId, reply.whatsappConfigId),
      senderType: SenderType.ADMIN,
      senderId: me,
      isRead: true,
    },
  });
  await prisma.escalation.updateMany({
    where: { conversationId, resolvedAt: null },
    data: { resolvedAt: new Date(), resolvedById: me },
  });
  await resolveMyEscalationAlerts(conversationId, me);
  return message;
}

interface StoredReply {
  id: string;
  content: string;
  metadata: unknown;
}

/** Sends a saved reply over WhatsApp; false when it didn't go out. `file` is its
 *  attachment, when the caller already has it. */
async function deliver(
  { conversation, transport }: Thread,
  message: StoredReply,
  quotedWhatsappId: string | null | undefined,
  file?: Buffer
): Promise<boolean> {
  const to = whatsappRecipient(conversation);
  if (!to) return true;
  try {
    if (!transport) throw new Error("WhatsApp is not configured for this clinic");
    const options = { replyToId: quotedWhatsappId };
    const { voice, media } = (message.metadata ?? {}) as AgentMessageMetadata;
    const path = voice?.storagePath ?? media?.storagePath;
    const bytes = path ? (file ?? (await downloadPatientMedia(path))) : null;
    if (path && !bytes) throw new Error("the attachment is no longer in storage");

    let sentId: string | null;
    if (bytes && voice) {
      sentId = await sendWhatsAppVoice(transport, to, { bytes, mimeType: voice.mimeType }, options);
    } else if (bytes && media) {
      const { mimeType, caption, filename } = media;
      const kind = outboundMediaKind(mimeType);
      const attachment = { kind, bytes, mimeType, caption, filename };
      sentId = await sendWhatsAppMedia(transport, to, attachment, options);
    } else {
      sentId = await sendWhatsAppText(transport, to, message.content, options);
    }
    // Kept so that the patient's reaction finds this message.
    if (sentId) {
      await prisma.message
        .update({ where: { id: message.id }, data: { whatsappMessageId: sentId } })
        .catch(() => {});
    }
    return true;
  } catch (e) {
    console.error("[staff-reply] WhatsApp delivery failed:", e);
    return false;
  }
}

async function reply(
  ctx: ClinicContext,
  thread: Thread,
  { replyToId, ...input }: Omit<NewReply, "whatsappConfigId">,
  file?: Buffer
): Promise<Result<SentReply>> {
  const conversationId = thread.conversation.id;
  // Only a message of this conversation can be quoted; anything else is left out.
  const quoted = replyToId
    ? await prisma.message.findFirst({
        where: { id: replyToId, conversationId },
        select: { id: true, whatsappMessageId: true },
      })
    : null;
  const message = await saveReply(ctx, conversationId, {
    ...input,
    replyToId: quoted?.id ?? null,
    whatsappConfigId: thread.transport?.configId ?? null,
  });
  const delivered = await deliver(thread, message, quoted?.whatsappMessageId, file);
  await touch(conversationId);
  return ok({
    messageId: message.id,
    createdAt: message.createdAt.toISOString(),
    whatsappSendFailed: !delivered,
  });
}

/** Moves the conversation to the top of the list. */
const touch = (id: string) =>
  prisma.conversation.update({ where: { id }, data: { updatedAt: new Date() } });

// ─── Files ───────────────────────────────────────────────────────────────────

/** Where the browser uploads an attachment or a voice note to, before sending it. */
export async function createStaffUpload(
  ctx: ClinicContext,
  conversationId: string,
  { mimeType, size, whatsappConfigId }: StaffUploadInput
): Promise<Result<UploadTarget>> {
  if (size > PATIENT_MEDIA_MAX_BYTES) return FILE_TOO_BIG;
  // Refused now rather than after a long upload.
  const thread = await openThread(ctx, conversationId, whatsappConfigId);
  if (!thread.ok) return thread;
  return ok(
    await createPatientMediaUploadUrl({ clinicId: ctx.clinic.id, conversationId, mimeType, size })
  );
}

/** An uploaded file's bytes, if it belongs to this conversation. */
async function uploadedFile(
  { conversation: { id, clinicId } }: Thread,
  path: string
): Promise<Result<Buffer>> {
  if (!path.startsWith(`${clinicId}/${id}/`)) return err("الملف غير صالح");
  const stored = await statPatientMedia(path);
  if (!stored) return UPLOAD_MISSING;
  if (stored.size > PATIENT_MEDIA_MAX_BYTES) return FILE_TOO_BIG;
  const bytes = await downloadPatientMedia(path);
  return bytes ? ok(bytes) : UPLOAD_MISSING;
}

const baseMime = (mime: string) => mime.split(";")[0].trim().toLowerCase();

// ─── Replies ─────────────────────────────────────────────────────────────────

export async function sendText(
  ctx: ClinicContext,
  conversationId: string,
  { content, replyToId, whatsappConfigId }: TextReplyInput
): Promise<Result<SentReply>> {
  const thread = await openThread(ctx, conversationId, whatsappConfigId);
  if (!thread.ok) return thread;
  return reply(ctx, thread.data, { content, replyToId });
}

export async function sendMedia(
  ctx: ClinicContext,
  conversationId: string,
  input: MediaReplyInput
): Promise<Result<SentReply>> {
  const thread = await openThread(ctx, conversationId, input.whatsappConfigId);
  if (!thread.ok) return thread;
  const file = await uploadedFile(thread.data, input.path);
  if (!file.ok) return file;
  return replyWithMedia(ctx, thread.data, input, file.data);
}

function replyWithMedia(
  ctx: ClinicContext,
  thread: Thread,
  { path, mimeType, filename, caption, width, height, replyToId }: MediaReplyInput,
  bytes: Buffer
): Promise<Result<SentReply>> {
  const media: MediaAttachmentMetadata = {
    kind: outboundMediaKind(mimeType),
    storagePath: path,
    mimeType: baseMime(mimeType),
    sizeBytes: bytes.byteLength,
    ...(filename && { filename }),
    ...(caption && { caption }),
    ...(width && height && { width, height }),
  };
  return reply(ctx, thread, { content: caption ?? "", metadata: { media }, replyToId }, bytes);
}

/** Sends a recording as a real voice message. Its transcript is made afterwards
 *  (`transcribeStaffVoice`), so it never delays the send. */
export async function sendVoice(
  ctx: ClinicContext,
  conversationId: string,
  { path, mimeType, durationSec, replyToId, whatsappConfigId }: VoiceReplyInput
): Promise<Result<SentReply>> {
  const thread = await openThread(ctx, conversationId, whatsappConfigId);
  if (!thread.ok) return thread;
  const file = await uploadedFile(thread.data, path);
  if (!file.ok) return file;
  const voice: VoiceMessageMetadata = {
    storagePath: path,
    mimeType: baseMime(mimeType),
    durationSec: durationSec ? Math.round(durationSec) : null,
    transcript: "",
    model: "",
    status: "transcribing",
  };
  const message = { content: STAFF_VOICE_PLACEHOLDER, metadata: { voice }, replyToId };
  return reply(ctx, thread.data, message, file.data);
}

/** Sends a saved reply as it is, and counts the use: the pool lists the most used first. */
export async function sendQuickReply(
  ctx: ClinicContext,
  conversationId: string,
  { quickReplyId, replyToId, whatsappConfigId }: SendQuickReplyInput
): Promise<Result<SentReply>> {
  const saved = await prisma.quickReply.findFirst({
    where: { id: quickReplyId, clinicId: ctx.clinic.id },
  });
  if (!saved) return err("الرد غير موجود");
  const thread = await openThread(ctx, conversationId, whatsappConfigId);
  if (!thread.ok) return thread;

  let sent: Result<SentReply>;
  if (saved.mediaPath && saved.mediaMimeType) {
    const bytes = await downloadPatientMedia(saved.mediaPath);
    if (!bytes) return err("تعذّر تحميل صورة الرد");
    // A copy of its own: changing the saved reply must not break messages already sent.
    const { path, contentType } = await uploadPatientMedia({
      clinicId: ctx.clinic.id,
      conversationId,
      bytes,
      contentType: saved.mediaMimeType,
    });
    const media = {
      path,
      mimeType: contentType,
      caption: saved.content,
      width: saved.mediaWidth ?? undefined,
      height: saved.mediaHeight ?? undefined,
      replyToId,
    };
    sent = await replyWithMedia(ctx, thread.data, media, bytes);
  } else {
    sent = await reply(ctx, thread.data, { content: saved.content, replyToId });
  }
  await prisma.quickReply
    .update({ where: { id: saved.id }, data: { usageCount: { increment: 1 } } })
    .catch(() => {});
  return sent;
}

/** Sends a reply again after WhatsApp refused it, from the same number. */
export async function retryDelivery(ctx: ClinicContext, messageId: string): Promise<Result> {
  const message = await prisma.message.findFirst({
    where: { id: messageId, clinicId: ctx.clinic.id, senderType: SenderType.ADMIN },
    include: { conversation: true, replyTo: { select: { whatsappMessageId: true } } },
  });
  if (!message || !(await canAccessMessage(ctx, messageId))) return err("الرسالة غير موجودة");
  if (message.whatsappMessageId) return ok(undefined); // it did go out
  const { conversation } = message;
  const transport = await staffTransport(ctx, conversation.id, message.whatsappConfigId);
  const delivered = await deliver(
    { conversation, transport },
    message,
    message.replyTo?.whatsappMessageId
  );
  return delivered ? ok(undefined) : err("تعذّر الإرسال عبر واتساب");
}

/** Sends an approved template: the way to reach someone whose 24 hours have passed. */
export async function sendTemplate(
  ctx: ClinicContext,
  conversationId: string,
  { name, language, variables, renderedText }: SendTemplateInput
): Promise<Result<Omit<SentReply, "whatsappSendFailed">>> {
  const conversation = await findInboxConversation(ctx, conversationId);
  if (!conversation) return CONVERSATION_NOT_FOUND;
  const to = whatsappRecipient(conversation);
  if (!to) return err("القوالب لمحادثات واتساب فقط.");

  const [number, allowed] = await Promise.all([
    getClinicWhatsappCredentials(ctx.clinic.id),
    inboxNumberScope(ctx).then((scope) => sendableNumberIds(scope, conversationId)),
  ]);
  if (!number || (allowed && !allowed.includes(number.configId))) {
    return err("لم يتم إعداد واتساب لهذه العيادة.");
  }
  let whatsappMessageId: string | null;
  try {
    whatsappMessageId = await sendTemplateMessage(
      to,
      { name, languageCode: language, variables },
      number
    );
  } catch (e) {
    console.error("[staff-reply] template send failed:", e);
    return err("فشل إرسال القالب عبر واتساب.");
  }
  const message = await saveReply(ctx, conversationId, {
    content: renderedText,
    whatsappConfigId: number.configId,
    whatsappMessageId,
  });
  await touch(conversationId);
  return ok({ messageId: message.id, createdAt: message.createdAt.toISOString() });
}

// ─── Voice transcripts ───────────────────────────────────────────────────────

/** Older ones are given up on. */
const TRANSCRIBE_WITHIN_MS = 2 * 24 * 60 * 60_000;

/** Staff voice notes still waiting for a transcript. */
export async function pendingStaffVoices(now = Date.now()): Promise<string[]> {
  const rows = await prisma.message.findMany({
    where: {
      senderType: SenderType.ADMIN,
      createdAt: { gt: new Date(now - TRANSCRIBE_WITHIN_MS) },
      metadata: { path: ["voice", "status"], equals: "transcribing" },
    },
    select: { id: true },
    take: 200,
  });
  return rows.map((r) => r.id);
}

/** Writes down what a staff voice note says, for the inbox and for the AI if it takes
 *  the conversation back. Safe to run twice; throws when it is worth trying again. */
export async function transcribeStaffVoice(messageId: string): Promise<void> {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  const voice = (message?.metadata as AgentMessageMetadata | null)?.voice;
  if (!message || voice?.status !== "transcribing" || !voice.storagePath) return;
  const bytes = await downloadPatientMedia(voice.storagePath);
  if (!bytes) throw new Error("the recording could not be read");

  const { text, model, durationSec } = await transcribeAudio({ bytes, mimeType: voice.mimeType });
  const audioSeconds = voice.durationSec ?? durationSec;
  await chargeTranscription({
    clinicId: message.clinicId,
    sessionId: message.sessionId,
    messageId,
    model,
    audioSeconds,
  }).catch((e) => {
    if (!isDuplicateChargeError(e)) console.error("[staff-voice] charging failed:", e);
  });
  await finishVoice(messageId, {
    transcript: text,
    model,
    durationSec: audioSeconds,
    status: text ? "transcribed" : "failed",
  });
}

/** Every try failed: the inbox stops saying the transcript is on its way. */
export const failStaffVoice = (messageId: string) => finishVoice(messageId, { status: "failed" });

async function finishVoice(messageId: string, result: Partial<VoiceMessageMetadata>) {
  // Read again: a reaction may have been added to the metadata meanwhile.
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  const metadata = message?.metadata as AgentMessageMetadata | null;
  if (!metadata?.voice) return;
  const next = { ...metadata, voice: { ...metadata.voice, ...result } };
  await prisma.message.update({
    where: { id: messageId },
    data: {
      content: result.transcript || STAFF_VOICE_PLACEHOLDER,
      metadata: next as unknown as Prisma.InputJsonValue,
    },
  });
}
