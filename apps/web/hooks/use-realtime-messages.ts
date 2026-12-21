"use client";

import { useEffect, useRef } from "react";
import type {
  RealtimeEscalationRow,
  RealtimeEvent,
  RealtimeInternalNoteRow,
  RealtimeMessageNoteRow,
  RealtimeMessageRow,
  RealtimeStaffAlertRow,
} from "@clinica/core/lib/realtime-events";
import { subscribeRealtime } from "@/lib/realtime";

export type {
  RealtimeEscalationRow,
  RealtimeInternalNoteRow,
  RealtimeMessageNoteRow,
  RealtimeMessageRow,
  RealtimeStaffAlertRow,
} from "@clinica/core/lib/realtime-events";

// Live inbox updates from the API. It has already checked that this user may see
// each event; the filters below only pick what each screen is showing.

/** Runs `onEvent` for every live event while `enabled`. */
function useRealtimeEvents(onEvent: (event: RealtimeEvent) => void, enabled = true) {
  const ref = useRef(onEvent);
  ref.current = onEvent;
  useEffect(() => {
    if (!enabled) return;
    return subscribeRealtime({ onEvent: (event) => ref.current(event) });
  }, [enabled]);
}

/**
 * Runs `onResync` when live updates may have been missed (the connection dropped
 * and came back). Nothing is replayed: re-read what the screen shows.
 */
export function useRealtimeResync(onResync: () => void, enabled = true) {
  const ref = useRef(onResync);
  ref.current = onResync;
  useEffect(() => {
    if (!enabled) return;
    return subscribeRealtime({ onResync: () => ref.current() });
  }, [enabled]);
}

export function useRealtimeMessages(
  conversationId: string | null,
  onNewMessage: (row: RealtimeMessageRow) => void
) {
  useRealtimeEvents((event) => {
    if (event.table !== "messages" || event.op !== "insert") return;
    if (event.row.conversationId === conversationId) onNewMessage(event.row);
  }, !!conversationId);
}

export function useRealtimeEscalations(
  onInsert: (row: RealtimeEscalationRow) => void,
  onResolve: (row: RealtimeEscalationRow) => void,
  clinicId: string,
  /** Colleague alerts addressed to the signed-in member. */
  staffAlerts?: {
    userId: string;
    onAlert: (row: RealtimeStaffAlertRow, event: "insert" | "update") => void;
  }
) {
  useRealtimeEvents((event) => {
    if (event.table === "escalations") {
      if (event.op === "insert") onInsert(event.row);
      else if (event.row.resolvedAt) onResolve(event.row);
    } else if (event.table === "staff_alerts" && event.row.recipientId === staffAlerts?.userId) {
      staffAlerts.onAlert(event.row, event.op);
    }
  }, !!clinicId);
}

/** Live staff-only notes for the open conversation: thread notes
 *  (`internal_notes`) and notes pinned to a message (`message_notes`). */
export function useRealtimeInternalNotes(
  conversationId: string | null,
  onInsert: (row: RealtimeInternalNoteRow) => void,
  onDelete?: (id: string) => void,
  messageNotes?: {
    onInsert: (row: RealtimeMessageNoteRow) => void;
    onDelete: (id: string) => void;
  }
) {
  useRealtimeEvents((event) => {
    if (event.table === "internal_notes") {
      // A delete carries only the id; removing an unknown one is a no-op.
      if (event.op === "delete") onDelete?.(event.id);
      else if (event.row.conversationId === conversationId) onInsert(event.row);
    } else if (event.table === "message_notes") {
      if (event.op === "delete") messageNotes?.onDelete(event.id);
      else if (event.row.conversationId === conversationId) messageNotes?.onInsert(event.row);
    }
  }, !!conversationId);
}

export function useRealtimeConversations(
  clinicId: string,
  onNewMessage: (row: RealtimeMessageRow) => void,
  /** Fired when an existing message row changes — e.g. a TTS agent reply gets
   *  its `metadata.voice` attached after the row was first inserted, so the
   *  admin sees the audio player without a reload. */
  onUpdateMessage?: (row: RealtimeMessageRow) => void
) {
  // Every conversation, not just the open one: the sidebar needs them all.
  useRealtimeEvents((event) => {
    if (event.table !== "messages" || event.row.clinicId !== clinicId) return;
    if (event.op === "insert") onNewMessage(event.row);
    else onUpdateMessage?.(event.row);
  });
}
