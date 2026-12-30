import "#server-only";
import { mergeConversations } from "./conversationMerge";
import { Channel, MessageDelivery, SenderType } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import {
  handleWhatsAppMessage,
  handleWhatsAppVoiceMessage,
  handleWhatsAppImageMessage,
  handleWhatsAppMediaMessage,
  handleWhatsAppStructuredMessage,
  handleWhatsAppReaction,
  handleUnsupportedWhatsAppMessage,
} from "./agentRunner";
import { storedAt, type InboundEnvelope } from "../../lib/meta/whatsapp-inbound";
import { routeStaffInbound } from "./staff/ingest";
import { markCampaignReply } from "./messageStatus";
import { OPT_OUT_CONFIRMATION, detectOptOutReply } from "./campaigns/optOut";
import { contactAddress } from "../../lib/campaigns/shared";
import { resolveActiveSession } from "./agentSession";
import { sendWhatsAppText, type WhatsAppTransport } from "../../lib/whatsapp/transport";
import { findLidChatPhone, findSavedContactName } from "../../lib/evolution/client";
import { armDebounce } from "./debounce";
import type { AgentMessageMetadata } from "../../agent/types";

/**
 * Handles one inbound WhatsApp message exactly once, however often it is delivered or
 * retried. `retry` = an earlier attempt of ours failed part-way. Returns the
 * conversation that may now be waiting for a reply.
 */
export async function processInboundWhatsApp(
  envelope: InboundEnvelope,
  creds: WhatsAppTransport,
  { retry = false }: { retry?: boolean } = {}
): Promise<string | null> {
  const stored = await prisma.message.findFirst({
    where: {
      clinicId: creds.clinicId,
      whatsappMessageId: envelope.messageId,
      senderType: SenderType.USER,
    },
    select: {
      conversationId: true,
      processedAt: true,
      metadata: true,
      conversation: { select: { clinic: { select: { debounceSeconds: true } } } },
    },
  });
  if (!stored) return routeInbound(envelope, creds);
  // Stored, but the attempt may have died before asking for a reply.
  if (retry && !stored.processedAt && isAnswerable(envelope, stored.metadata)) {
    await armDebounce(
      stored.conversationId,
      creds.clinicId,
      envelope.message.kind === "voice",
      stored.conversation.clinic.debounceSeconds
    );
  }
  return stored.conversationId;
}

/** Whether the handlers would have asked the agent to answer this message. */
function isAnswerable({ message }: InboundEnvelope, metadata: unknown): boolean {
  const meta = metadata as AgentMessageMetadata | null;
  switch (message.kind) {
    case "text":
      return true;
    case "voice":
      return meta?.voice?.status === "transcribed";
    case "image":
      return !!message.caption?.trim() || !!meta?.media?.analysis;
    default:
      return false;
  }
}

/**
 * Routes one inbound WhatsApp message to its handler — shared by the Meta Cloud
 * API webhook and the Evolution webhook, which each parse their own payload
 * format into an `InboundEnvelope`. `creds` is the clinic's transport, used to
 * download media and send any immediate notice back. Returns the conversation it
 * landed in, or null when there is nothing to answer.
 */
async function routeInbound(
  envelope: InboundEnvelope,
  creds: WhatsAppTransport
): Promise<string | null> {
  const { phone, userId, name, messageId, quotedWamid, message } = envelope;
  // Stored at WhatsApp's send time: a message delivered late (webhook retried
  // while the app was down, phone reconnecting) keeps its place in the thread.
  const sentAt = storedAt(envelope.sentAt);
  console.log(
    `[wa-debug] processMessage phone=${phone ?? "(hidden)"} userId=${userId ?? "(none)"} messageId=${messageId} kind=${message.kind}`
  );
  // Reactions, system notices and empty bodies carry nothing to answer.
  if (message.kind === "ignore") {
    console.log(
      `[wa-debug] DROP: kind=ignore (reaction/system/empty body) — not stored. messageId=${messageId}`
    );
    return null;
  }

  // Team assistant (#89): a link code, or a linked clinic member writing from
  // their own WhatsApp — never the patient pipeline. Their text/voice continue
  // below on their own (inbox-hidden) assistant thread.
  const staffRoute = await routeStaffInbound(envelope, creds);
  if (staffRoute === "handled") return null;

  const conversation = staffRoute
    ? { id: staffRoute.staffConversationId }
    : await resolveConversation(
        creds.clinicId,
        { phone, userId, name },
        creds.provider === "EVOLUTION"
          ? {
              savedNameFor: (p) => findSavedContactName(creds.instanceName, p),
              phoneForLid: (lid) => findLidChatPhone(creds.instanceName, lid),
            }
          : {}
      );

  if (!staffRoute) {
    // Campaigns: a reply counts as a response; «إيقاف» / «stop» opts out.
    await markCampaignReply(creds.clinicId, conversation.id).catch((e) =>
      console.error("[campaigns] failed to mark reply:", e)
    );
    if (message.kind === "text") {
      const optedOut = await detectOptOutReply({
        clinicId: creds.clinicId,
        conversationId: conversation.id,
        // Either id may be the one on file; campaigns check both (audience.ts altAddress).
        address: contactAddress(phone, userId),
        text: message.text,
      }).catch((e) => {
        console.error("[campaigns] opt-out check failed:", e);
        return null;
      });
      if (optedOut) {
        await answerOptOut(conversation.id, envelope, creds, message.text);
        return null;
      }
    }
  }

  // Voice notes are downloaded, stored, transcribed, then answered like text.
  if (message.kind === "voice") {
    console.log(`[wa-debug] routing → voice handler convId=${conversation.id}`);
    await handleWhatsAppVoiceMessage(
      conversation.id,
      { phone, userId },
      { mediaId: message.mediaId, mimeType: message.mimeType },
      messageId,
      creds,
      quotedWamid,
      sentAt
    );
    return conversation.id;
  }

  // Images are archived, and read by the agent only if the clinic enabled it.
  if (message.kind === "image") {
    console.log(`[wa-debug] routing → image handler convId=${conversation.id}`);
    await handleWhatsAppImageMessage(
      conversation.id,
      { phone, userId },
      { mediaId: message.mediaId, mimeType: message.mimeType, caption: message.caption },
      messageId,
      creds,
      quotedWamid,
      sentAt
    );
    return conversation.id;
  }

  // Video / document / sticker: archived, then escalated to a human.
  if (message.kind === "media") {
    console.log(
      `[wa-debug] routing → media(${message.mediaKind}) handler convId=${conversation.id}`
    );
    await handleWhatsAppMediaMessage(
      conversation.id,
      { phone, userId },
      {
        mediaKind: message.mediaKind,
        mediaId: message.mediaId,
        mimeType: message.mimeType,
        filename: message.filename,
        caption: message.caption,
      },
      messageId,
      creds,
      quotedWamid,
      sentAt
    );
    return conversation.id;
  }

  // Location / contact card / order: stored as text, then escalated.
  if (message.kind === "structured") {
    console.log(
      `[wa-debug] routing → structured(${message.structuredKind}) handler convId=${conversation.id}`
    );
    await handleWhatsAppStructuredMessage(
      conversation.id,
      { phone, userId },
      { structuredKind: message.structuredKind, data: message.data, summary: message.summary },
      messageId,
      creds,
      quotedWamid,
      sentAt
    );
    return conversation.id;
  }

  // Emoji reaction: attached to the message it reacts to (by wamid), not stored
  // as a separate bubble.
  if (message.kind === "reaction") {
    console.log(`[wa-debug] routing → reaction handler convId=${conversation.id}`);
    await handleWhatsAppReaction(conversation.id, message.targetWamid, message.emoji);
    return conversation.id;
  }

  // An unknown/unsupported type — record what came in and escalate to a human.
  if (message.kind === "unsupported") {
    console.log(`[wa-debug] routing → unsupported-media handler convId=${conversation.id}`);
    await handleUnsupportedWhatsAppMessage(
      creds.clinicId,
      conversation.id,
      { phone, userId },
      message,
      messageId,
      creds,
      sentAt
    );
    return conversation.id;
  }

  // Hands off to the agent: it persists the user message + reply (linked to the
  // active session) and sends the reply back over the Cloud API.
  console.log(`[wa-debug] routing → text handler convId=${conversation.id}`);
  await handleWhatsAppMessage(
    conversation.id,
    { phone, userId },
    message.text,
    messageId,
    creds,
    quotedWamid,
    sentAt
  );
  return conversation.id;
}

/**
 * Records an opt-out reply and answers it with a short confirmation instead of
 * the AI (the message is stored already processed, so the agent skips it).
 */
async function answerOptOut(
  conversationId: string,
  envelope: InboundEnvelope,
  creds: WhatsAppTransport,
  text: string
): Promise<void> {
  const sessionId = await resolveActiveSession(conversationId, creds.clinicId);
  const now = new Date();
  await prisma.message.create({
    data: {
      conversationId,
      sessionId,
      clinicId: creds.clinicId,
      senderType: SenderType.USER,
      content: text,
      isRead: false,
      whatsappMessageId: envelope.messageId,
      whatsappConfigId: creds.configId,
      processedAt: now,
      ...(storedAt(envelope.sentAt) ? { createdAt: storedAt(envelope.sentAt)! } : {}),
    },
  });
  const reply = await prisma.message.create({
    data: {
      conversationId,
      sessionId,
      clinicId: creds.clinicId,
      senderType: SenderType.AGENT,
      content: OPT_OUT_CONFIRMATION,
      isRead: true,
      whatsappConfigId: creds.configId,
      deliveryStatus: MessageDelivery.QUEUED,
      metadata: { source: "opt_out" },
    },
  });
  try {
    const wamid = await sendWhatsAppText(
      creds,
      { phone: envelope.phone, userId: envelope.userId },
      OPT_OUT_CONFIRMATION
    );
    await prisma.message.update({
      where: { id: reply.id },
      data: {
        deliveryStatus: MessageDelivery.SENT,
        ...(wamid ? { whatsappMessageId: wamid } : {}),
      },
    });
  } catch (err) {
    console.error("[campaigns] failed to confirm opt-out:", err);
    await prisma.message.update({
      where: { id: reply.id },
      data: { deliveryStatus: MessageDelivery.FAILED },
    });
  }
  await prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: now } });
}

/**
 * Finds (or creates) the one conversation for this contact within the clinic.
 *
 * A contact is identified by phone (classic) and/or BSUID (`userId`, present
 * once they message with a hidden phone). Either can arrive alone, and the same
 * person may show up as phone-only on one message and BSUID-only on the next, so
 * we look up by BSUID first (the stable, always-present-going-forward key), fall
 * back to the legacy phone key, and backfill whichever identifier was missing.
 */
export async function resolveConversation(
  clinicId: string,
  {
    phone: knownPhone,
    userId,
    name,
  }: { phone: string | null; userId: string | null; name: string },
  opts: {
    /** Evolution: the clinic's address-book name for a phone (null if not saved).
     *  Asked only when a conversation first learns its phone. */
    savedNameFor?: (phone: string) => Promise<string | null>;
    /** Evolution: the phone of a hidden-number chat, from its stored messages.
     *  Asked only before opening a new hidden-id-only thread, so a person
     *  already known by phone isn't split in two. */
    phoneForLid?: (lidJid: string) => Promise<string | null>;
  } = {}
) {
  let phone = knownPhone;
  const savedName = async (p: string): Promise<string | null> =>
    opts.savedNameFor
      ? opts.savedNameFor(p).catch((e) => {
          console.warn("[wa] saved-name lookup failed:", e);
          return null;
        })
      : null;
  let conversation =
    (userId &&
      (await prisma.conversation.findUnique({
        where: { clinicId_whatsappUserId: { clinicId, whatsappUserId: userId } },
      }))) ||
    null;
  if (!conversation && !phone && userId?.endsWith("@lid") && opts.phoneForLid) {
    phone = await opts.phoneForLid(userId).catch((e) => {
      console.warn("[wa] hidden-number phone lookup failed:", e);
      return null;
    });
  }
  const byPhone = phone
    ? await prisma.conversation.findUnique({
        where: { clinicId_whatsappPhone: { clinicId, whatsappPhone: phone } },
      })
    : null;
  if (conversation && byPhone && conversation.id !== byPhone.id) {
    // The same person had two threads — one known by phone, one by hidden id
    // (e.g. different clinic numbers saw them differently). This message carries
    // both, so merge them into one conversation.
    try {
      const keptId = await mergeConversations(conversation.id, byPhone.id);
      conversation = await prisma.conversation.findUnique({ where: { id: keptId } });
    } catch (err) {
      // Never lose the message over a failed merge — it'll be retried the next
      // time this contact writes with both identifiers.
      console.error("[wa] failed to merge duplicate conversations:", err);
    }
  } else if (!conversation) {
    conversation = byPhone;
  }
  console.log(
    `[wa-debug] conversation lookup phone=${phone ?? "(hidden)"} userId=${userId ?? "(none)"} → ${
      conversation ? `found id=${conversation.id}` : "NOT FOUND (will create)"
    }`
  );

  if (!conversation) {
    const saved = phone ? await savedName(phone) : null;
    conversation = await prisma.conversation.create({
      data: {
        clinicId,
        channel: Channel.WHATSAPP,
        whatsappPhone: phone,
        whatsappUserId: userId,
        // A thread opened by the clinic's own message has no contact name yet.
        whatsappName: saved ?? (name || phone),
        whatsappNameSaved: !!saved,
      },
    });
    console.log(`[wa-debug] conversation CREATED id=${conversation.id}`);
    return conversation;
  }

  // Backfill any identifier/name we now know but the stored row is missing, so
  // the phone and BSUID views of the same person stay one thread.
  const patch: {
    whatsappPhone?: string;
    whatsappUserId?: string;
    whatsappName?: string;
    whatsappNameSaved?: boolean;
  } = {};
  if (phone && !conversation.whatsappPhone) patch.whatsappPhone = phone;
  if (userId && !conversation.whatsappUserId) patch.whatsappUserId = userId;
  // A name the clinic saved in its phone (history sync) isn't replaced by the
  // contact's profile name.
  if (name && !conversation.whatsappNameSaved && conversation.whatsappName !== name) {
    patch.whatsappName = name;
  }
  // A hidden-number chat just revealed its phone: the clinic's address book is
  // keyed by phone, so a name saved for it can match only now.
  if (patch.whatsappPhone && !conversation.whatsappNameSaved) {
    const saved = await savedName(patch.whatsappPhone);
    if (saved) {
      patch.whatsappName = saved;
      patch.whatsappNameSaved = true;
    }
  }
  if (Object.keys(patch).length > 0) {
    try {
      conversation = await prisma.conversation.update({
        where: { id: conversation.id },
        data: patch,
      });
    } catch (e) {
      // A unique clash here would mean the identifier belongs to another thread,
      // which the merge above already handles — never fail the message for it.
      console.warn(`[wa-debug] conversation backfill skipped (unique clash):`, e);
    }
  }
  return conversation;
}
