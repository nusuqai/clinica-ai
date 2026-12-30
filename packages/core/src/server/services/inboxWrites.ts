import "#server-only";
import { NoteVisibility, StaffAlertKind } from "@prisma/client";
import type { ClinicContext } from "../../lib/auth-context";
import { conversationScopeWhere, inboxNumberScope, messageScopeWhere } from "../../lib/inbox-scope";
import { prisma } from "../../lib/prisma";
import type {
  EscalateInput,
  LabelInput,
  MessageNoteInput,
  ReminderInput,
} from "../../lib/validations/inbox";
import { err, ok, type Result } from "./_result";
import {
  assignConversationAs,
  isInboxTeammate,
  resolveMyEscalationAlerts,
  type InboxLabelItem,
  type InternalNoteItem,
} from "./inbox";
import { CONVERSATION_NOT_FOUND, findInboxConversation } from "./messages";
import { notifyColleagueEscalation } from "./staff/notifications";

// Inbox utilities, write side (inbox.ts reads them). The caller holds `messages`; each
// function checks that what it touches is in the clinic, in the caller's branches and,
// for personal things, the caller's own.

const NOT_FOUND = err("العنصر غير موجود");
const NOT_TEAMMATE = err("هذا العضو لا يملك صلاحية الرسائل");
const LABEL_EXISTS = err("لديك تصنيف بنفس الاسم");

const changed = ({ count }: { count: number }): Result => (count ? ok(undefined) : NOT_FOUND);

// ─── Pins and labels (per user) ──────────────────────────────────────────────

export async function setPinned(
  ctx: ClinicContext,
  conversationId: string,
  pinned: boolean
): Promise<Result> {
  if (!(await findInboxConversation(ctx, conversationId))) return CONVERSATION_NOT_FOUND;
  const key = { userId: ctx.user.id, conversationId };
  if (pinned) {
    await prisma.conversationPin.upsert({
      where: { userId_conversationId: key },
      create: { ...key, clinicId: ctx.clinic.id },
      update: {},
    });
  } else {
    await prisma.conversationPin.deleteMany({ where: key });
  }
  return ok(undefined);
}

const myLabels = (ctx: ClinicContext) => ({ clinicId: ctx.clinic.id, ownerId: ctx.user.id });

export async function createLabel(
  ctx: ClinicContext,
  { name, color }: LabelInput
): Promise<Result<InboxLabelItem>> {
  if (await prisma.inboxLabel.count({ where: { ...myLabels(ctx), name } })) return LABEL_EXISTS;
  const label = await prisma.inboxLabel.create({
    data: { ...myLabels(ctx), name, color },
    select: { id: true, name: true, color: true },
  });
  return ok(label);
}

export async function updateLabel(
  ctx: ClinicContext,
  id: string,
  { name, color }: LabelInput
): Promise<Result> {
  const clash = await prisma.inboxLabel.count({
    where: { ...myLabels(ctx), name, NOT: { id } },
  });
  if (clash) return LABEL_EXISTS;
  return changed(
    await prisma.inboxLabel.updateMany({ where: { ...myLabels(ctx), id }, data: { name, color } })
  );
}

export async function deleteLabel(ctx: ClinicContext, id: string): Promise<Result> {
  return changed(await prisma.inboxLabel.deleteMany({ where: { ...myLabels(ctx), id } }));
}

/** Replaces the caller's labels on a conversation (other users' are untouched). */
export async function setConversationLabels(
  ctx: ClinicContext,
  conversationId: string,
  labelIds: string[]
): Promise<Result> {
  if (!(await findInboxConversation(ctx, conversationId))) return CONVERSATION_NOT_FOUND;
  const mine = await prisma.inboxLabel.findMany({ where: myLabels(ctx), select: { id: true } });
  const myIds = mine.map((l) => l.id);
  await prisma.$transaction([
    prisma.conversationLabel.deleteMany({ where: { conversationId, labelId: { in: myIds } } }),
    prisma.conversationLabel.createMany({
      data: myIds
        .filter((id) => labelIds.includes(id))
        .map((labelId) => ({ labelId, conversationId })),
      skipDuplicates: true,
    }),
  ]);
  return ok(undefined);
}

// ─── Colleagues ──────────────────────────────────────────────────────────────

export async function assignConversation(
  ctx: ClinicContext,
  conversationId: string,
  assigneeId: string | null
): Promise<Result> {
  const conversation = await findInboxConversation(ctx, conversationId);
  if (!conversation) return CONVERSATION_NOT_FOUND;
  if (assigneeId && !(await isInboxTeammate(ctx.clinic.id, assigneeId))) return NOT_TEAMMATE;
  await assignConversationAs({
    clinicId: ctx.clinic.id,
    actorId: ctx.user.id,
    conversation,
    assigneeId,
  });
  return ok(undefined);
}

export async function escalateToColleague(
  ctx: ClinicContext,
  conversationId: string,
  { recipientId, messageId, note }: EscalateInput
): Promise<Result> {
  const clinicId = ctx.clinic.id;
  const actorId = ctx.user.id;
  if (!(await findInboxConversation(ctx, conversationId))) return CONVERSATION_NOT_FOUND;
  if (recipientId === actorId) return err("لا يمكنك التصعيد لنفسك");
  if (!(await isInboxTeammate(clinicId, recipientId))) return NOT_TEAMMATE;

  const message = messageId
    ? await prisma.message.findFirst({
        where: { id: messageId, conversationId },
        select: { id: true },
      })
    : null;
  const alert = await prisma.staffAlert.create({
    data: {
      clinicId,
      conversationId,
      messageId: message?.id ?? null,
      recipientId,
      actorId,
      kind: StaffAlertKind.ESCALATION,
      note,
    },
    select: { id: true },
  });
  await notifyColleagueEscalation({
    clinicId,
    alertId: alert.id,
    conversationId,
    recipientId,
    actorId,
    note,
  });
  return ok(undefined);
}

/** Closes a colleague's escalation or assignment. The one it was sent to and the one
 *  who sent it both can. */
export async function resolveStaffAlert(ctx: ClinicContext, id: string): Promise<Result> {
  const me = ctx.user.id;
  return changed(
    await prisma.staffAlert.updateMany({
      where: {
        id,
        clinicId: ctx.clinic.id,
        resolvedAt: null,
        OR: [{ recipientId: me }, { actorId: me }],
      },
      data: { resolvedAt: new Date(), resolvedById: me },
    })
  );
}

// ─── Reminders ───────────────────────────────────────────────────────────────

/** Allows for a clock that runs a little behind. */
const PAST_TOLERANCE_MS = 60_000;

export async function createReminder(
  ctx: ClinicContext,
  conversationId: string,
  { dueAt, note, visibility }: ReminderInput
): Promise<Result> {
  if (!(await findInboxConversation(ctx, conversationId))) return CONVERSATION_NOT_FOUND;
  if (dueAt.getTime() < Date.now() - PAST_TOLERANCE_MS) return err("اختر وقتًا في المستقبل");
  await prisma.conversationReminder.create({
    data: {
      clinicId: ctx.clinic.id,
      conversationId,
      createdById: ctx.user.id,
      dueAt,
      note,
      visibility,
    },
  });
  return ok(undefined);
}

/** Anyone who sees a shared reminder may close it; a private one only its creator. */
export async function completeReminder(ctx: ClinicContext, id: string): Promise<Result> {
  return changed(
    await prisma.conversationReminder.updateMany({
      where: {
        id,
        clinicId: ctx.clinic.id,
        doneAt: null,
        OR: [{ createdById: ctx.user.id }, { visibility: NoteVisibility.CLINIC }],
      },
      data: { doneAt: new Date(), doneById: ctx.user.id },
    })
  );
}

/** Deleting is the creator's call only. */
export async function deleteReminder(ctx: ClinicContext, id: string): Promise<Result> {
  return changed(
    await prisma.conversationReminder.deleteMany({
      where: { id, clinicId: ctx.clinic.id, createdById: ctx.user.id },
    })
  );
}

// ─── Notes the patient never sees ────────────────────────────────────────────

/** A staff-only message in the thread. */
export async function addInternalNote(
  ctx: ClinicContext,
  conversationId: string,
  content: string
): Promise<Result<InternalNoteItem>> {
  if (!(await findInboxConversation(ctx, conversationId))) return CONVERSATION_NOT_FOUND;
  const note = await prisma.internalNote.create({
    data: { clinicId: ctx.clinic.id, conversationId, authorId: ctx.user.id, content },
  });
  // Answering a colleague's escalation with a note counts as handling it.
  await resolveMyEscalationAlerts(conversationId, ctx.user.id);
  return ok({
    id: note.id,
    content: note.content,
    authorId: ctx.user.id,
    authorName: ctx.user.profile.fullName,
    createdAt: note.createdAt.toISOString(),
  });
}

export async function deleteInternalNote(ctx: ClinicContext, id: string): Promise<Result> {
  return changed(
    await prisma.internalNote.deleteMany({
      where: { id, clinicId: ctx.clinic.id, authorId: ctx.user.id },
    })
  );
}

/** A note attached to one message. */
export async function addMessageNote(
  ctx: ClinicContext,
  messageId: string,
  { content, visibility }: MessageNoteInput
): Promise<Result> {
  const message = await prisma.message.findFirst({
    where: {
      id: messageId,
      clinicId: ctx.clinic.id,
      ...messageScopeWhere(await inboxNumberScope(ctx)),
    },
    select: { conversationId: true },
  });
  if (!message) return NOT_FOUND;
  await prisma.messageNote.create({
    data: {
      clinicId: ctx.clinic.id,
      conversationId: message.conversationId,
      messageId,
      authorId: ctx.user.id,
      content,
      visibility,
    },
  });
  return ok(undefined);
}

export async function deleteMessageNote(ctx: ClinicContext, id: string): Promise<Result> {
  return changed(
    await prisma.messageNote.deleteMany({
      where: { id, clinicId: ctx.clinic.id, authorId: ctx.user.id },
    })
  );
}

// ─── The AI in a conversation ────────────────────────────────────────────────

/** Closes one escalation (the button beside a message). The AI stays as it is. */
export async function resolveEscalation(ctx: ClinicContext, id: string): Promise<Result> {
  return changed(
    await prisma.escalation.updateMany({
      where: {
        id,
        clinicId: ctx.clinic.id,
        resolvedAt: null,
        conversation: conversationScopeWhere(await inboxNumberScope(ctx)),
      },
      data: { resolvedAt: new Date(), resolvedById: ctx.user.id },
    })
  );
}

/** Closes every open escalation of a conversation. One that paused the AI leaves it paused
 *  until the team turns it on. */
export async function resolveConversationEscalations(
  ctx: ClinicContext,
  conversationId: string
): Promise<Result> {
  const res = changed(
    await prisma.escalation.updateMany({
      where: {
        conversationId,
        clinicId: ctx.clinic.id,
        resolvedAt: null,
        conversation: conversationScopeWhere(await inboxNumberScope(ctx)),
      },
      data: { resolvedAt: new Date(), resolvedById: ctx.user.id },
    })
  );
  if (res.ok) await resolveMyEscalationAlerts(conversationId, ctx.user.id);
  return res;
}

/** Pauses or resumes the AI for one chat session. */
export async function setSessionAiEnabled(
  ctx: ClinicContext,
  sessionId: string,
  enabled: boolean
): Promise<Result> {
  const clinicId = ctx.clinic.id;
  const me = ctx.user.id;
  const { count } = await prisma.chatSession.updateMany({
    where: {
      id: sessionId,
      clinicId,
      conversation: conversationScopeWhere(await inboxNumberScope(ctx)),
    },
    data: { aiEnabled: enabled, aiToggledById: me, aiToggledAt: new Date() },
  });
  if (!count) return NOT_FOUND;
  // Handing control back to the AI settles the session's open escalations.
  if (enabled) {
    await prisma.escalation.updateMany({
      where: { sessionId, clinicId, resolvedAt: null },
      data: { resolvedAt: new Date(), resolvedById: me },
    });
  }
  return ok(undefined);
}
