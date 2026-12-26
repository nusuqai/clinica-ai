import "#server-only";
import { Channel, type SenderType } from "@prisma/client";
import type { AgentMessageMetadata } from "../../agent/types";
import { quoteKindOf, quoteSnippet } from "../../lib/message-quote";
import { prisma } from "../../lib/prisma";
import {
  getConversationMessages,
  getOrCreateWebConversation,
  getSessionMessages,
  type SessionMessage,
} from "./agentSession";
import { getOrCreateStaffWebConversation } from "./staff/link";

// What the chat bubble shows when it opens. Its replies: channels/web.ts.

export interface WebChatMessage {
  id: string;
  content: string;
  senderType: SenderType;
  metadata: AgentMessageMetadata | null;
  createdAt: string;
  /** The message this one quotes, cut to a preview. */
  replyTo: { id: string; senderType: SenderType; snippet: string } | null;
}

export interface WebChatState {
  /** Also what the browser listens to for live messages. */
  conversationId: string;
  messages: WebChatMessage[];
}

/** Across sessions: the agent remembers the whole conversation, so the screen shows its
 *  recent part too. */
const HISTORY_LIMIT = 50;

export async function patientChat(clinicId: string, userId: string): Promise<WebChatState> {
  return recentMessages(await getOrCreateWebConversation(userId, clinicId));
}

/** A visitor's chat. Its id, kept by their browser, is the only key to it: so only a chat of
 *  this clinic's website that belongs to no account. Null when there is none. */
export async function guestChat(clinicId: string, id: string): Promise<WebChatState | null> {
  const found = await prisma.conversation.count({
    where: { id, clinicId, channel: Channel.WEB, userId: null },
  });
  return found ? recentMessages(id) : null;
}

/** The member's thread with the team assistant. The live session only: the assistant forgets
 *  older ones, so showing them would mislead. */
export async function staffChat(clinicId: string, userId: string): Promise<WebChatState> {
  const conversationId = await getOrCreateStaffWebConversation(clinicId, userId);
  const session = await prisma.chatSession.findFirst({
    where: { conversationId, expiresAt: { gt: new Date() } },
    orderBy: { startedAt: "desc" },
    select: { id: true },
  });
  const messages = session ? await getSessionMessages(session.id) : [];
  return { conversationId, messages: messages.map(toWebChatMessage) };
}

async function recentMessages(conversationId: string): Promise<WebChatState> {
  const messages = await getConversationMessages(conversationId, { take: HISTORY_LIMIT });
  return { conversationId, messages: messages.map(toWebChatMessage) };
}

function toWebChatMessage(m: SessionMessage): WebChatMessage {
  return {
    id: m.id,
    content: m.content,
    senderType: m.senderType,
    metadata: m.metadata,
    createdAt: m.createdAt.toISOString(),
    replyTo: m.replyTo
      ? {
          id: m.replyTo.id,
          senderType: m.replyTo.senderType,
          snippet: quoteSnippet(m.replyTo.content, quoteKindOf(m.replyTo.metadata)),
        }
      : null,
  };
}
