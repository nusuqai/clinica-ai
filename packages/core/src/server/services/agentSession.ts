import "#server-only";
import { prisma } from "../../lib/prisma";
import { routedBranchTag } from "./agentRouting";
import { Channel, SenderType, MessageDelivery, type Prisma } from "@prisma/client";
import type { AgentMessageMetadata } from "../../agent/types";

/**
 * Session window in minutes, measured from the session's first message.
 * Configurable via the SESSION_MINUTES env var; defaults to 30.
 *
 * The session only scopes the AI toggle, escalations and usage grouping — the
 * agent's context is built per CONVERSATION (agentMemory.ts, #29), so a new
 * session no longer starts the agent cold.
 */
const envSessionMinutes = Number(process.env.SESSION_MINUTES);
export const SESSION_MINUTES =
  Number.isFinite(envSessionMinutes) && envSessionMinutes > 0 ? envSessionMinutes : 30;

export interface SessionMessage {
  id: string;
  content: string;
  senderType: SenderType;
  metadata: AgentMessageMetadata | null;
  createdAt: Date;
  clinicId: string;
  sessionId: string | null;
  /** The earlier message this one quotes — may sit in an older session, which
   *  is exactly when the agent needs it spelled out. */
  replyTo?: {
    id: string;
    content: string;
    senderType: SenderType;
    metadata: AgentMessageMetadata | null;
  } | null;
}

/**
 * Maps a quoted WhatsApp wamid to our Message id within the conversation. Null
 * when it isn't a message we stored (it predates wamid tracking, or was sent
 * outside the system) — the reply is still kept, just unlinked.
 */
export async function resolveReplyToId(
  conversationId: string,
  quotedWamid: string | null
): Promise<string | null> {
  if (!quotedWamid) return null;
  const target = await prisma.message.findFirst({
    where: { conversationId, whatsappMessageId: quotedWamid },
    select: { id: true },
  });
  return target?.id ?? null;
}

/**
 * Returns the active session for a conversation, creating one if none is live.
 * A session is live while `expiresAt > now`; otherwise a fresh window starts
 * (SESSION_MINUTES). `thread_id` for the agent = this session id.
 */
export async function resolveActiveSession(
  conversationId: string,
  clinicId: string
): Promise<string> {
  const now = new Date();
  const live = await prisma.chatSession.findFirst({
    where: { conversationId, expiresAt: { gt: now } },
    orderBy: { startedAt: "desc" },
    select: { id: true },
  });
  if (live) return live.id;

  // A manual pause (staff turned the AI off by hand) sticks across sessions
  // until someone turns it back on. Automatic pauses (escalation, reply from
  // the phone) have no toggler and still reset with the new session.
  const previous = await prisma.chatSession.findFirst({
    where: { conversationId },
    orderBy: { startedAt: "desc" },
    select: { aiEnabled: true, aiToggledById: true, aiToggledAt: true },
  });
  const keepPaused = previous && !previous.aiEnabled && previous.aiToggledById !== null;

  const session = await prisma.chatSession.create({
    data: {
      conversationId,
      startedAt: now,
      expiresAt: new Date(now.getTime() + SESSION_MINUTES * 60_000),
      clinicId: clinicId,
      ...(keepPaused && {
        aiEnabled: false,
        aiToggledById: previous.aiToggledById,
        aiToggledAt: previous.aiToggledAt,
      }),
    },
    select: { id: true },
  });
  return session.id;
}

/** Whether AI auto-reply is currently on for this session. */
export async function isSessionAiEnabled(sessionId: string): Promise<boolean> {
  const session = await prisma.chatSession.findUnique({
    where: { id: sessionId },
    select: { aiEnabled: true },
  });
  return session?.aiEnabled ?? true;
}

const MESSAGE_INCLUDE = {
  replyTo: { select: { id: true, content: true, senderType: true, metadata: true } },
} satisfies Prisma.MessageInclude;

type MessageRow = Prisma.MessageGetPayload<{ include: typeof MESSAGE_INCLUDE }>;

function toSessionMessage(m: MessageRow): SessionMessage {
  return {
    id: m.id,
    content: m.content,
    senderType: m.senderType as SessionMessage["senderType"],
    metadata: (m.metadata as AgentMessageMetadata | null) ?? null,
    createdAt: m.createdAt,
    clinicId: m.clinicId,
    sessionId: m.sessionId,
    replyTo: m.replyTo
      ? {
          id: m.replyTo.id,
          content: m.replyTo.content,
          senderType: m.replyTo.senderType,
          metadata: (m.replyTo.metadata as AgentMessageMetadata | null) ?? null,
        }
      : null,
  };
}

/** Prior messages of a session, oldest first, for LLM context. */
export async function getSessionMessages(sessionId: string): Promise<SessionMessage[]> {
  const messages = await prisma.message.findMany({
    where: { sessionId },
    orderBy: { createdAt: "asc" },
    include: MESSAGE_INCLUDE,
  });
  return messages.map(toSessionMessage);
}

/**
 * The newest `take` messages of a conversation in a time window, returned
 * oldest first — across sessions (agent memory, #29). `after` is exclusive,
 * `upTo` inclusive.
 */
export async function getConversationMessages(
  conversationId: string,
  window: {
    after?: Date | null;
    upTo?: Date | null;
    take: number;
    /** Only the messages of this clinic number (agent memory is per number);
     *  null/absent = every message (the website chat has no numbers). */
    numberId?: string | null;
  }
): Promise<SessionMessage[]> {
  const createdAt: Prisma.DateTimeFilter = {};
  if (window.after) createdAt.gt = window.after;
  if (window.upTo) createdAt.lte = window.upTo;
  const rows = await prisma.message.findMany({
    where: {
      conversationId,
      ...(Object.keys(createdAt).length && { createdAt }),
      ...(window.numberId && { whatsappConfigId: window.numberId }),
    },
    orderBy: { createdAt: "desc" },
    take: window.take,
    include: MESSAGE_INCLUDE,
  });
  return rows.reverse().map(toSessionMessage);
}

export async function persistUserMessage(
  conversationId: string,
  sessionId: string,
  clinicId: string,
  content: string,
  senderId: string | null,
  /** Optional metadata — e.g. `{ voice }` for a transcribed voice note. */
  metadata: AgentMessageMetadata | null = null,
  /** The inbound WhatsApp message id (wamid), so a later reaction can attach. */
  whatsappMessageId: string | null = null,
  /** The wamid the patient quoted (WhatsApp `context.id`), linked as replyToId. */
  quotedWamid: string | null = null,
  /** The clinic WhatsApp number it arrived on (WhatsappConfig id). */
  whatsappConfigId: string | null = null,
  /** When it was sent (WhatsApp's time, see storedAt) — null = now. */
  sentAt: Date | null = null
): Promise<SessionMessage> {
  const m = await prisma.message.create({
    data: {
      conversationId,
      sessionId,
      ...(sentAt ? { createdAt: sentAt } : {}),
      senderType: SenderType.USER,
      senderId,
      content,
      isRead: false,
      metadata: metadata ? (metadata as unknown as Prisma.InputJsonValue) : undefined,
      whatsappMessageId,
      whatsappConfigId,
      branchId: await routedBranchTag(conversationId, whatsappConfigId),
      replyToId: await resolveReplyToId(conversationId, quotedWamid),
      clinicId,
    },
  });
  await touchConversation(conversationId);
  return {
    id: m.id,
    content: m.content,
    senderType: SenderType.USER,
    metadata,
    createdAt: m.createdAt,
    clinicId: m.clinicId,
    sessionId: m.sessionId,
  };
}

export async function persistAgentMessage(
  conversationId: string,
  sessionId: string,
  clinicId: string,
  content: string,
  metadata: AgentMessageMetadata | null,
  /**
   * Delivery lifecycle. Defaults to SENT (the inline web/voice-notice paths send
   * immediately). The debounce processor passes QUEUED: it persists the reply as
   * a checkpoint BEFORE sending, so a send failure re-delivers this same row
   * without re-running or re-charging the agent.
   */
  deliveryStatus: MessageDelivery = MessageDelivery.SENT,
  /** The AI employee that wrote this reply (inbox attribution); null for
   *  system notices. */
  aiAgentId: string | null = null,
  /** The clinic WhatsApp number it goes out from — set when saved, so even a
   *  reply that fails to send belongs to its number (and branch). */
  whatsappConfigId: string | null = null
): Promise<SessionMessage> {
  const m = await prisma.message.create({
    data: {
      conversationId,
      sessionId,
      senderType: SenderType.AGENT,
      content,
      isRead: true,
      metadata: metadata ? (metadata as unknown as Prisma.InputJsonValue) : undefined,
      clinicId,
      deliveryStatus,
      aiAgentId,
      whatsappConfigId,
      branchId: await routedBranchTag(conversationId, whatsappConfigId),
    },
  });
  await touchConversation(conversationId);
  return {
    id: m.id,
    content: m.content,
    senderType: SenderType.AGENT,
    metadata,
    createdAt: m.createdAt,
    clinicId: m.clinicId,
    sessionId: m.sessionId,
  };
}

/**
 * The unprocessed inbound user messages of a conversation, oldest first — the
 * burst the debounce processor is about to consolidate. Their shared `sessionId`
 * is the live session to answer in (a <15s window can't cross a 30-min session).
 */
export async function getUnprocessedUserMessages(
  conversationId: string
): Promise<{ id: string; sessionId: string | null; whatsappConfigId: string | null }[]> {
  return prisma.message.findMany({
    where: { conversationId, senderType: SenderType.USER, processedAt: null },
    orderBy: { createdAt: "asc" },
    select: { id: true, sessionId: true, whatsappConfigId: true },
  });
}

/**
 * An already-generated agent reply that never reached the patient (a prior send
 * failed, or crashed between persist and send). The processor re-delivers this
 * instead of re-running the agent — so a send retry never re-charges AI.
 */
export async function findUndeliveredAgentReply(conversationId: string): Promise<{
  id: string;
  sessionId: string | null;
  clinicId: string;
  content: string;
  sendAttempts: number;
  whatsappConfigId: string | null;
} | null> {
  return prisma.message.findFirst({
    where: {
      conversationId,
      senderType: SenderType.AGENT,
      deliveryStatus: { in: [MessageDelivery.QUEUED, MessageDelivery.FAILED] },
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      sessionId: true,
      clinicId: true,
      content: true,
      sendAttempts: true,
      whatsappConfigId: true,
    },
  });
}

/** Marks an outbound agent reply delivered (records the wamid) or failed. */
export async function markAgentDelivery(
  messageId: string,
  status: MessageDelivery,
  opts: {
    whatsappMessageId?: string | null;
    /** The clinic WhatsApp number the reply went out from. */
    whatsappConfigId?: string | null;
    incrementAttempts?: boolean;
  } = {}
): Promise<void> {
  await prisma.message
    .update({
      where: { id: messageId },
      data: {
        deliveryStatus: status,
        ...(opts.whatsappMessageId ? { whatsappMessageId: opts.whatsappMessageId } : {}),
        ...(opts.whatsappConfigId ? { whatsappConfigId: opts.whatsappConfigId } : {}),
        ...(opts.incrementAttempts ? { sendAttempts: { increment: 1 } } : {}),
      },
    })
    .catch((err) => console.error("[debounce] failed to update agent delivery:", err));
}

/** Records the WhatsApp wamid on an already-persisted message (agent/staff
 *  replies get their wamid only after the send returns). Best-effort. */
export async function setMessageWhatsappId(
  messageId: string,
  whatsappMessageId: string | null
): Promise<void> {
  if (!whatsappMessageId) return;
  await prisma.message
    .update({ where: { id: messageId }, data: { whatsappMessageId } })
    .catch((err) => console.error("[wa] failed to store wamid:", err));
}

async function touchConversation(conversationId: string) {
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });
}

/** The single WEB conversation for a logged-in user in a clinic (created on
 * first use). */
export async function getOrCreateWebConversation(
  userId: string,
  clinicId: string
): Promise<string> {
  const existing = await prisma.conversation.findUnique({
    where: { clinicId_userId_channel: { clinicId, userId, channel: Channel.WEB } },
    select: { id: true },
  });
  if (existing) return existing.id;
  const created = await prisma.conversation.create({
    data: { clinicId, userId, channel: Channel.WEB },
    select: { id: true },
  });
  return created.id;
}

/**
 * Resolves a guest (no account) WEB conversation. Reuses `conversationId` if
 * it's still a valid, unclaimed guest conversation (channel WEB, no userId —
 * this scopes it away from any logged-in user's conversation); otherwise
 * creates a fresh one. The browser is the only place the id is stored, same
 * pattern as a guest cart id.
 */
export async function getOrCreateGuestWebConversation(
  conversationId: string | null,
  clinicId: string
): Promise<string> {
  if (conversationId) {
    const existing = await prisma.conversation.findFirst({
      where: { id: conversationId, clinicId, channel: Channel.WEB, userId: null },
      select: { id: true },
    });
    if (existing) return existing.id;
  }
  const created = await prisma.conversation.create({
    data: { clinicId, channel: Channel.WEB },
    select: { id: true },
  });
  return created.id;
}
