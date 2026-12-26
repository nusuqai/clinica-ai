"use server";

import { api, route, type ApiResult } from "@/lib/api";
import type { UploadTarget } from "@clinica/core/lib/storage";
import type { QuickReplyValues } from "@clinica/core/lib/validations/quick-replies";
import type { QuickReplyItem } from "@clinica/core/server/services/quickReplies";

// The clinic's pool of saved replies: apps/api/src/modules/quick-replies.

export async function fetchQuickReplies(): Promise<{
  items: QuickReplyItem[];
  canManage: boolean;
}> {
  const res = await api.get<{ items: QuickReplyItem[]; canManage: boolean }>("quick-replies");
  return res.ok ? res.data : { items: [], canManage: false };
}

/** Signed upload slot for a quick-reply image (browser uploads directly). */
export async function createQuickReplyMediaUpload(
  mimeType: string,
  size: number
): Promise<ApiResult<UploadTarget>> {
  return api.post("quick-replies/uploads", { mimeType, size });
}

export async function createQuickReply(
  input: QuickReplyValues
): Promise<ApiResult<{ id: string }>> {
  return api.post("quick-replies", input);
}

export async function updateQuickReply(id: string, input: QuickReplyValues): Promise<ApiResult> {
  return api.put(route`quick-replies/${id}`, input);
}

export async function deleteQuickReply(id: string): Promise<ApiResult> {
  return api.delete(route`quick-replies/${id}`);
}
