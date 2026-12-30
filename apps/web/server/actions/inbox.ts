"use server";

import { api, route, type ApiResult } from "@/lib/api";
import type { ConversationRouting } from "@clinica/core/server/services/agentRouting";
import type { EscalateValues, ReminderValues } from "@clinica/core/lib/validations/inbox";
import type {
  InboxLabelItem,
  InternalNoteItem,
  listMyOpenReminders,
} from "@clinica/core/server/services/inbox";

// The tools around a conversation: apps/api/src/modules/inbox/inbox.controller.ts.

type Visibility = ReminderValues["visibility"];

// ─── Branch routing ──────────────────────────────────────────────────────────

/** Which branch's AI agent holds the chat, and where it can be moved. Null: couldn't check. */
export async function fetchConversationRouting(
  conversationId: string
): Promise<ConversationRouting | null> {
  const res = await api.get<ConversationRouting>(
    route`inbox/conversations/${conversationId}/routing`
  );
  return res.ok ? res.data : null;
}

/** Hands the chat to a branch's AI agent, or back to reception (null). */
export async function moveConversationToBranch(
  conversationId: string,
  branchId: string | null
): Promise<ApiResult> {
  return api.put(route`inbox/conversations/${conversationId}/routing`, { branchId });
}

/** For testing (NEXT_PUBLIC_DEV_TOOLS): the AI forgets this chat; the messages stay. */
export async function clearConversationAiContext(conversationId: string): Promise<ApiResult> {
  return api.post(route`inbox/conversations/${conversationId}/clear-ai-context`);
}

// ─── Pins and labels (per user) ──────────────────────────────────────────────

export async function setConversationPinned(
  conversationId: string,
  pinned: boolean
): Promise<ApiResult> {
  return api.put(route`inbox/conversations/${conversationId}/pin`, { pinned });
}

export async function createLabel(name: string, color: string): Promise<ApiResult<InboxLabelItem>> {
  return api.post("inbox/labels", { name, color });
}

export async function updateLabel(
  labelId: string,
  name: string,
  color: string
): Promise<ApiResult> {
  return api.put(route`inbox/labels/${labelId}`, { name, color });
}

export async function deleteLabel(labelId: string): Promise<ApiResult> {
  return api.delete(route`inbox/labels/${labelId}`);
}

/** Replaces the caller's labels on a conversation (other users' are untouched). */
export async function setConversationLabels(
  conversationId: string,
  labelIds: string[]
): Promise<ApiResult> {
  return api.put(route`inbox/conversations/${conversationId}/labels`, { labelIds });
}

// ─── Colleagues ──────────────────────────────────────────────────────────────

export async function assignConversation(
  conversationId: string,
  assigneeId: string | null
): Promise<ApiResult> {
  return api.put(route`inbox/conversations/${conversationId}/assignee`, { assigneeId });
}

export async function escalateToColleague({
  conversationId,
  ...body
}: EscalateValues & { conversationId: string }): Promise<ApiResult> {
  return api.post(route`inbox/conversations/${conversationId}/alerts`, body);
}

export async function resolveStaffAlert(alertId: string): Promise<ApiResult> {
  return api.post(route`inbox/alerts/${alertId}/resolve`);
}

// ─── Reminders ───────────────────────────────────────────────────────────────

export async function createReminder({
  conversationId,
  ...body
}: ReminderValues & { conversationId: string }): Promise<ApiResult> {
  return api.post(route`inbox/conversations/${conversationId}/reminders`, body);
}

export async function completeReminder(reminderId: string): Promise<ApiResult> {
  return api.post(route`inbox/reminders/${reminderId}/complete`);
}

export async function deleteReminder(reminderId: string): Promise<ApiResult> {
  return api.delete(route`inbox/reminders/${reminderId}`);
}

type OpenReminder = Awaited<ReturnType<typeof listMyOpenReminders>>[number];

/** The caller's open reminders, for the dashboard-wide timers. Null: couldn't check. */
export async function fetchMyOpenReminders(): Promise<OpenReminder[] | null> {
  const res = await api.get<OpenReminder[]>("inbox/reminders");
  return res.ok ? res.data : null;
}

// ─── Notes the patient never sees ────────────────────────────────────────────

export async function addInternalNote(
  conversationId: string,
  content: string
): Promise<ApiResult<InternalNoteItem>> {
  return api.post(route`inbox/conversations/${conversationId}/notes`, { content });
}

export async function deleteInternalNote(noteId: string): Promise<ApiResult> {
  return api.delete(route`inbox/notes/${noteId}`);
}

export async function addMessageNote({
  messageId,
  ...body
}: {
  messageId: string;
  content: string;
  visibility: Visibility;
}): Promise<ApiResult> {
  return api.post(route`inbox/messages/${messageId}/notes`, body);
}

export async function deleteMessageNote(noteId: string): Promise<ApiResult> {
  return api.delete(route`inbox/message-notes/${noteId}`);
}
