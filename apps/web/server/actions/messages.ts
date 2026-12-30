"use server";

import { revalidatePath } from "next/cache";
import { api, route, type ApiResult } from "@/lib/api";
import type { UploadTarget } from "@clinica/core/lib/storage";
import type {
  MediaReplyInput,
  SendTemplateInput,
  VoiceReplyInput,
} from "@clinica/core/lib/validations/inbox";
import type { SentReply } from "@clinica/core/server/services/staffReplies";

// Replies to a patient, and the AI switch: apps/api/src/modules/inbox.

/** Sending a file waits for storage, then for WhatsApp to take up to 100 MB. */
const SEND = { timeoutMs: 4 * 60_000 };

function refreshed<T>(res: ApiResult<T>): ApiResult<T> {
  if (res.ok) revalidatePath("/admin/messages", "page");
  return res;
}

export async function sendAdminReply(
  conversationId: string,
  content: string,
  /** The message this reply quotes, if any. */
  replyToId?: string | null,
  /** The clinic number to send from; default: the last one used. */
  whatsappConfigId?: string | null
): Promise<ApiResult<SentReply>> {
  const body = { content, replyToId, whatsappConfigId };
  return refreshed(
    await api.post(route`inbox/conversations/${conversationId}/messages`, body, SEND)
  );
}

/** Where the browser uploads a file to, before sending it with one of the next two. */
export async function createStaffMediaUpload(
  conversationId: string,
  file: { mimeType: string; size: number },
  whatsappConfigId?: string | null
): Promise<ApiResult<UploadTarget>> {
  const body = { ...file, whatsappConfigId };
  return api.post(route`inbox/conversations/${conversationId}/uploads`, body);
}

export async function sendAdminMediaReply(
  conversationId: string,
  media: MediaReplyInput
): Promise<ApiResult<SentReply>> {
  return refreshed(await api.post(route`inbox/conversations/${conversationId}/media`, media, SEND));
}

export async function sendAdminVoiceReply(
  conversationId: string,
  voice: VoiceReplyInput
): Promise<ApiResult<SentReply>> {
  return refreshed(await api.post(route`inbox/conversations/${conversationId}/voice`, voice, SEND));
}

export async function sendQuickReply(
  conversationId: string,
  quickReplyId: string,
  replyToId?: string | null,
  whatsappConfigId?: string | null
): Promise<ApiResult<SentReply>> {
  const body = { quickReplyId, replyToId, whatsappConfigId };
  return refreshed(
    await api.post(route`inbox/conversations/${conversationId}/quick-reply`, body, SEND)
  );
}

/** Sends a saved reply again after WhatsApp refused it. */
export async function retryWhatsappDelivery(messageId: string): Promise<ApiResult> {
  return api.post(route`inbox/messages/${messageId}/retry`, undefined, SEND);
}

export async function sendWhatsappTemplate(
  conversationId: string,
  template: SendTemplateInput
): Promise<ApiResult<{ messageId: string; createdAt: string }>> {
  return refreshed(await api.post(route`inbox/conversations/${conversationId}/template`, template));
}

export async function resolveMessageEscalation(escalationId: string): Promise<ApiResult> {
  return refreshed(await api.post(route`inbox/escalations/${escalationId}/resolve`));
}

/** Every open escalation of the conversation. The AI stays as it is. */
export async function resolveConversationEscalations(conversationId: string): Promise<ApiResult> {
  return refreshed(
    await api.post(route`inbox/conversations/${conversationId}/escalations/resolve`)
  );
}

export async function setSessionAiEnabled(sessionId: string, enabled: boolean): Promise<ApiResult> {
  return refreshed(await api.put(route`inbox/sessions/${sessionId}/ai`, { enabled }));
}
