"use server";

import { Channel, type SenderType } from "@prisma/client";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@clinica/core/lib/prisma";
import {
  getOrCreateWebConversation,
  getConversationMessages,
  getSessionMessages,
  type SessionMessage,
} from "@clinica/core/server/services/agentSession";
import { quoteKindOf, quoteSnippet } from "@clinica/core/lib/message-quote";
import type { AgentMessageMetadata } from "@clinica/core/agent/types";
import { getClinicContext } from "@/lib/auth";
import { isTeamRole } from "@clinica/core/server/services/staff/access";
import { getOrCreateStaffWebConversation } from "@clinica/core/server/services/staff/link";

export interface WebChatMessage {
  id: string;
  content: string;
  senderType: SenderType;
  metadata: AgentMessageMetadata | null;
  createdAt: string;
  /** The message this one quotes (e.g. a staff reply picked in the inbox),
   *  reduced to a preview — only the snippet leaves the server. */
  replyTo: { id: string; senderType: SenderType; snippet: string } | null;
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

/**
 * How many recent messages the patient/guest widget shows, across sessions. The
 * agent remembers the whole conversation (#29), so the screen shows its recent
 * history too — not just the live session, which read as "empty chat, yet the
 * assistant knows what I said".
 */
const HISTORY_LIMIT = 50;

export interface WebChatState {
  conversationId: string;
  messages: WebChatMessage[];
}

/**
 * Loads the caller's WEB conversation id (for realtime) and its recent messages
 * across sessions (HISTORY_LIMIT).
 */
export async function getWebChatMessages(): Promise<WebChatState | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const membership = await prisma.clinicMember.findFirst({
    where: { userId: user.id, clinic: { isActive: true } },
    orderBy: { createdAt: "asc" },
    select: { clinicId: true },
  });
  if (!membership) return null;

  const conversationId = await getOrCreateWebConversation(user.id, membership.clinicId);
  const messages = await getConversationMessages(conversationId, { take: HISTORY_LIMIT });

  return {
    conversationId,
    messages: messages.map(toWebChatMessage),
  };
}

/**
 * Loads history for a guest (no account) WEB conversation. `conversationId`
 * comes from the browser's localStorage — deliberately unauthenticated, but
 * scoped to `channel: WEB, userId: null` so it can never read a logged-in
 * user's conversation even if a guest id were guessed.
 */
export async function getGuestChatMessages(conversationId: string): Promise<WebChatState | null> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, channel: Channel.WEB, userId: null },
    select: { id: true },
  });
  if (!conversation) return null;

  const messages = await getConversationMessages(conversationId, { take: HISTORY_LIMIT });

  return {
    conversationId,
    messages: messages.map(toWebChatMessage),
  };
}

/**
 * The team assistant's bubble (#89): the member's own assistant thread in this
 * host's clinic and its active session's messages. Live session only — the team
 * assistant has no cross-session memory, so older turns would mislead.
 */
export async function getStaffChatMessages(): Promise<WebChatState | null> {
  const ctx = await getClinicContext();
  if (!ctx || ctx.viaPlatformAdmin || !isTeamRole(ctx.role)) return null;
  const conversationId = await getOrCreateStaffWebConversation(ctx.clinic.id, ctx.user.id);
  const activeSession = await prisma.chatSession.findFirst({
    where: { conversationId, expiresAt: { gt: new Date() } },
    orderBy: { startedAt: "desc" },
    select: { id: true },
  });
  const messages = activeSession ? await getSessionMessages(activeSession.id) : [];
  return { conversationId, messages: messages.map(toWebChatMessage) };
}
