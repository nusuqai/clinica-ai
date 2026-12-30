import "#server-only";
import { ConversationKind, NoteVisibility } from "@prisma/client";
import { z } from "zod";
import {
  can,
  findActiveClinic,
  loadCurrentUser,
  resolveClinicContext,
  type ClinicContext,
} from "../../lib/auth-context";
import { inboxNumberScope, type InboxNumberScope } from "../../lib/inbox-scope";
import { prisma } from "../../lib/prisma";
import type { RealtimeEvent, RealtimeMessageRow } from "../../lib/realtime-events";

// From "a row changed" to "what this viewer is told". The database announces ids
// (migration 20261222000001_realtime_notify); here the rows are loaded once per
// batch, then checked against each connected viewer without more queries.

/** The NOTIFY channel, named in the migration. */
export const INBOX_CHANNEL = "inbox_changes";

const changeSchema = z.object({
  table: z.enum(["messages", "escalations", "staff_alerts", "internal_notes", "message_notes"]),
  op: z.enum(["insert", "update", "delete"]),
  id: z.uuid(),
  clinicId: z.uuid(),
  conversationId: z.uuid(),
});
export type InboxChange = z.infer<typeof changeSchema>;

export function parseInboxChange(payload: string | undefined): InboxChange | null {
  try {
    return changeSchema.parse(JSON.parse(payload ?? ""));
  } catch {
    return null;
  }
}

// ─── Viewers ──────────────────────────────────────────────────────────────────

/** Someone connected to one clinic, and what they may follow there. */
export interface RealtimeViewer {
  userId: string;
  clinicId: string;
  /** Works the inbox (the "messages" permission). Others only follow their own chat. */
  inbox: boolean;
  /** Which messages, for branch-limited staff. See lib/inbox-scope. */
  scope: InboxNumberScope;
}

export async function realtimeViewer(ctx: ClinicContext): Promise<RealtimeViewer> {
  const inbox = can(ctx, "messages");
  return {
    userId: ctx.user.id,
    clinicId: ctx.clinic.id,
    inbox,
    scope: inbox
      ? await inboxNumberScope(ctx)
      : { numberIds: [], clinicNumberIds: [], branchIds: [] },
  };
}

/** The same viewer with today's rights, or null once they have none here. Streams
 *  stay open for long, so access is re-read while they do. */
export async function refreshRealtimeViewer(
  userId: string,
  clinicSlug: string
): Promise<RealtimeViewer | null> {
  const [user, clinic] = await Promise.all([
    loadCurrentUser(userId, ""),
    findActiveClinic(clinicSlug),
  ]);
  const ctx = user && clinic && (await resolveClinicContext(user, clinic));
  return ctx ? realtimeViewer(ctx) : null;
}

// ─── Loading ──────────────────────────────────────────────────────────────────

interface ConversationFacts {
  ownerId: string | null;
  /** False for a member's private thread with the team assistant. */
  customer: boolean;
  /** Where its messages belong: what branch scope keys on. */
  places: readonly MessagePlace[];
}

/** The number a message went through, and the branch its chat was routed to. */
interface MessagePlace {
  whatsappConfigId: string | null;
  branchId: string | null;
}

export interface LoadedChange {
  clinicId: string;
  conversation: ConversationFacts;
  event: RealtimeEvent;
  /** Of the message this is about, when it is about one message. */
  place?: MessagePlace;
}

const uniq = (ids: string[]) => [...new Set(ids)];
const iso = (d: Date) => d.toISOString();
const isoOrNull = (d: Date | null) => d?.toISOString() ?? null;

/** Loads what changed, in the order given. Rows deleted since are left out. */
export async function loadInboxChanges(changes: InboxChange[]): Promise<LoadedChange[]> {
  if (changes.length === 0) return [];
  const idsOf = (table: InboxChange["table"]) => ({
    in: uniq(changes.filter((c) => c.table === table && c.op !== "delete").map((c) => c.id)),
  });
  const conversationIds = { in: uniq(changes.map((c) => c.conversationId)) };

  const [messages, escalations, alerts, internalNotes, messageNotes, conversations, places] =
    await Promise.all([
      prisma.message.findMany({
        where: { id: idsOf("messages") },
        select: {
          id: true,
          conversationId: true,
          sessionId: true,
          senderType: true,
          senderId: true,
          aiAgentId: true,
          replyToId: true,
          content: true,
          metadata: true,
          isRead: true,
          createdAt: true,
          clinicId: true,
          whatsappConfigId: true,
          branchId: true,
        },
      }),
      prisma.escalation.findMany({ where: { id: idsOf("escalations") } }),
      prisma.staffAlert.findMany({ where: { id: idsOf("staff_alerts") } }),
      prisma.internalNote.findMany({ where: { id: idsOf("internal_notes") } }),
      prisma.messageNote.findMany({
        where: { id: idsOf("message_notes") },
        include: { message: { select: { whatsappConfigId: true, branchId: true } } },
      }),
      prisma.conversation.findMany({
        where: { id: conversationIds },
        select: { id: true, userId: true, kind: true },
      }),
      prisma.message.findMany({
        where: {
          conversationId: conversationIds,
          OR: [{ whatsappConfigId: { not: null } }, { branchId: { not: null } }],
        },
        select: { conversationId: true, whatsappConfigId: true, branchId: true },
        distinct: ["conversationId", "whatsappConfigId", "branchId"],
      }),
    ]);

  const events = new Map<string, Pick<LoadedChange, "event" | "place">>();
  const put = (event: Exclude<RealtimeEvent, { op: "delete" }>, place?: MessagePlace) =>
    events.set(event.row.id, { event, place });
  // `op` is filled in per change below: one row can be inserted and updated in
  // the same batch.
  for (const { branchId, ...m } of messages) {
    put(
      { table: "messages", op: "insert", row: { ...m, createdAt: iso(m.createdAt) } },
      { whatsappConfigId: m.whatsappConfigId, branchId }
    );
  }
  for (const e of escalations) {
    put({
      table: "escalations",
      op: "insert",
      row: {
        id: e.id,
        conversationId: e.conversationId,
        sessionId: e.sessionId,
        reason: e.reason,
        createdAt: iso(e.createdAt),
        resolvedAt: isoOrNull(e.resolvedAt),
      },
    });
  }
  for (const a of alerts) {
    put({
      table: "staff_alerts",
      op: "insert",
      row: {
        id: a.id,
        conversationId: a.conversationId,
        messageId: a.messageId,
        recipientId: a.recipientId,
        actorId: a.actorId,
        kind: a.kind,
        note: a.note,
        createdAt: iso(a.createdAt),
        resolvedAt: isoOrNull(a.resolvedAt),
      },
    });
  }
  for (const n of internalNotes) {
    put({ table: "internal_notes", op: "insert", row: { ...n, createdAt: iso(n.createdAt) } });
  }
  for (const n of messageNotes) {
    put(
      {
        table: "message_notes",
        op: "insert",
        row: {
          id: n.id,
          conversationId: n.conversationId,
          messageId: n.messageId,
          authorId: n.authorId,
          content: n.content,
          visibility: n.visibility,
          createdAt: iso(n.createdAt),
        },
      },
      n.message
    );
  }

  const facts = new Map<string, ConversationFacts & { places: MessagePlace[] }>(
    conversations.map((c) => [
      c.id,
      { ownerId: c.userId, customer: c.kind === ConversationKind.CUSTOMER, places: [] },
    ])
  );
  for (const p of places) facts.get(p.conversationId)?.places.push(p);

  return changes.flatMap((change): LoadedChange[] => {
    const conversation = facts.get(change.conversationId);
    if (!conversation) return [];
    const base = { clinicId: change.clinicId, conversation };
    if (change.op === "delete") {
      if (change.table !== "internal_notes" && change.table !== "message_notes") return [];
      return [{ ...base, event: { table: change.table, op: "delete", id: change.id } }];
    }
    const loaded = events.get(change.id);
    if (!loaded) return [];
    return [{ ...base, ...loaded, event: { ...loaded.event, op: change.op } as RealtimeEvent }];
  });
}

// ─── Visibility ───────────────────────────────────────────────────────────────

/**
 * What `viewer` is told about a change, or null for nothing.
 *
 *  - Inbox staff: customer conversations of their clinic; branch-limited staff
 *    only what went through their branches' numbers or the clinic-level ones, or
 *    was routed to them; never what was routed to another branch.
 *  - Colleague alerts: their recipient. Private notes: their author.
 *  - Anyone: messages in their OWN chat, stripped of internal metadata.
 */
export function realtimeEventFor(
  viewer: RealtimeViewer,
  { clinicId, conversation, event, place }: LoadedChange
): RealtimeEvent | null {
  if (viewer.clinicId !== clinicId) return null;

  if (event.table === "staff_alerts") {
    return viewer.inbox && event.row.recipientId === viewer.userId ? event : null;
  }

  if (viewer.inbox && conversation.customer && inScope(viewer.scope, conversation, place)) {
    const hidden =
      event.table === "message_notes" &&
      event.op === "insert" &&
      event.row.visibility !== NoteVisibility.CLINIC &&
      event.row.authorId !== viewer.userId;
    return hidden ? null : event;
  }

  if (event.table === "messages" && conversation.ownerId === viewer.userId) {
    return { ...event, row: ownChatRow(event.row) };
  }
  return null;
}

/** `place` undefined: the change is about the conversation, visible when any of
 *  its messages is. Otherwise it is about one message, and that one decides. */
function inScope(
  scope: InboxNumberScope,
  conversation: ConversationFacts,
  place: MessagePlace | undefined
): boolean {
  if (scope === null) return true;
  return (place ? [place] : conversation.places).some(
    (p) =>
      (p.whatsappConfigId !== null && scope.numberIds.includes(p.whatsappConfigId)) ||
      (p.whatsappConfigId !== null &&
        p.branchId === null &&
        scope.clinicNumberIds.includes(p.whatsappConfigId)) ||
      (p.branchId !== null && scope.branchIds.includes(p.branchId))
  );
}

/** Tool calls, sessions and staff ids are not the patient's business. */
function ownChatRow(row: RealtimeMessageRow): RealtimeMessageRow {
  return {
    ...row,
    metadata: null,
    sessionId: null,
    senderId: null,
    aiAgentId: null,
    whatsappConfigId: null,
  };
}
