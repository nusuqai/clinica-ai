"use server";

import { api, route, type ApiResult } from "@/lib/api";
import type { WebChatState } from "@clinica/core/server/services/webChat";

// What was said before in the chat bubble: apps/api/src/modules/ai-agent. Null: nothing to show.

const chat = (res: ApiResult<WebChatState>) => (res.ok ? res.data : null);

export async function getWebChatMessages() {
  return chat(await api.get<WebChatState>("agent/messages"));
}

/** A visitor's chat, by the id their browser keeps. */
export async function getGuestChatMessages(conversationId: string) {
  return chat(await api.get<WebChatState>(route`agent/guest/${conversationId}/messages`));
}

/** The member's thread with the team assistant. */
export async function getStaffChatMessages() {
  return chat(await api.get<WebChatState>("agent/staff/messages"));
}
