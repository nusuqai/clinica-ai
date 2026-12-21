import type { SenderType } from "@prisma/client";

// What the API streams on GET /api/realtime and the web hooks read. Client-safe:
// types only. Dates are ISO strings in UTC.
//
// SSE event names: "ready" (subscribed), "ping" (still alive), "resync" (changes
// were missed, refetch), and unnamed messages, each one RealtimeEvent as JSON.

export interface RealtimeMessageRow {
  id: string;
  conversationId: string;
  sessionId: string | null;
  senderType: SenderType;
  senderId: string | null;
  aiAgentId: string | null;
  /** The message this one quotes, if any. */
  replyToId: string | null;
  content: string;
  /** Null when the viewer is the patient, who refetches their chat instead. */
  metadata: unknown;
  isRead: boolean;
  createdAt: string;
  clinicId: string;
  /** The clinic WhatsApp number it came in on / went out from. */
  whatsappConfigId?: string | null;
}

export interface RealtimeEscalationRow {
  id: string;
  conversationId: string;
  sessionId: string;
  reason: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

/** A colleague escalation / assignment addressed to one team member. */
export interface RealtimeStaffAlertRow {
  id: string;
  conversationId: string;
  messageId: string | null;
  recipientId: string;
  actorId: string | null;
  kind: "ESCALATION" | "ASSIGNMENT";
  note: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

/** A staff-only note in the thread. */
export interface RealtimeInternalNoteRow {
  id: string;
  conversationId: string;
  clinicId: string;
  authorId: string | null;
  content: string;
  createdAt: string;
}

/** A staff-only note pinned to one message. */
export interface RealtimeMessageNoteRow {
  id: string;
  conversationId: string;
  messageId: string;
  authorId: string;
  content: string;
  visibility: "PRIVATE" | "CLINIC";
  createdAt: string;
}

export type RealtimeEvent =
  | { table: "messages"; op: "insert" | "update"; row: RealtimeMessageRow }
  | { table: "escalations"; op: "insert" | "update"; row: RealtimeEscalationRow }
  | { table: "staff_alerts"; op: "insert" | "update"; row: RealtimeStaffAlertRow }
  | { table: "internal_notes"; op: "insert"; row: RealtimeInternalNoteRow }
  | { table: "message_notes"; op: "insert"; row: RealtimeMessageNoteRow }
  | { table: "internal_notes" | "message_notes"; op: "delete"; id: string };
