"use server";

import { api, route, withQuery } from "@/lib/api";
import type {
  ConversationDetail,
  ConversationFilters,
  ConversationSummary,
  MessagePage,
  MessagePageQuery,
} from "@clinica/core/server/services/messages";
import type { InternalNoteItem } from "@clinica/core/server/services/inbox";

// What the inbox re-reads in the background: apps/api/src/modules/inbox. Null, NOT [], means
// "couldn't check" (a session being refreshed, the API restarting): the inbox then keeps
// what is on screen, where an empty answer would wipe it.

async function read<T>(path: string): Promise<T | null> {
  const res = await api.get<T>(path);
  return res.ok ? res.data : null;
}

export async function fetchConversations(
  filters: ConversationFilters
): Promise<ConversationSummary[] | null> {
  return read(withQuery("inbox/conversations", filters));
}

export async function fetchConversationDetail(
  conversationId: string
): Promise<ConversationDetail | null> {
  return read(route`inbox/conversations/${conversationId}`);
}

/** The newest page of a thread, or with `before` the one before the oldest message shown. */
export async function fetchMessages(
  conversationId: string,
  { before, whatsappConfigId }: MessagePageQuery = {}
): Promise<MessagePage | null> {
  return read(
    withQuery(route`inbox/conversations/${conversationId}/messages`, {
      beforeId: before?.id,
      beforeAt: before && new Date(before.createdAt).toISOString(),
      whatsappConfigId,
    })
  );
}

export async function fetchInternalNotes(
  conversationId: string
): Promise<InternalNoteItem[] | null> {
  return read(route`inbox/conversations/${conversationId}/notes`);
}

/** Re-seeds the dashboard's alert state after live updates were interrupted. */
export async function fetchOpenEscalationConversationIds(): Promise<string[] | null> {
  return read("inbox/escalated");
}

/** The red counter on the "needs my response" filter. */
export async function fetchNeedsMeCount(): Promise<number> {
  return (await read<{ count: number }>("inbox/needs-me"))?.count ?? 0;
}
