import "server-only";
import { ConversationKind, Role, type Channel, type Prisma } from "@prisma/client";
import { ROLE_LABELS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import {
  getMessagePage,
  type MessagePage,
  type MessagePageQuery,
} from "@/server/services/messages";

/**
 * The team's own chats with the assistant (#89), for the clinic ADMIN to read: who uses
 * it, for what, and how many units it takes. Read-only. Callers authorize (ADMIN only).
 */

const USAGE_DAYS = 30;

export interface AssistantChat {
  id: string;
  /** The member; for a number nobody holds any more, its WhatsApp name. */
  name: string;
  /** Their role, or null once they left the team. */
  roleLabel: string | null;
  channel: Channel;
  lastMessage: string;
  /** ISO. */
  lastMessageAt: string;
  /** The assistant's replies in the last `usageDays`, and the units they took. */
  replies: number;
  units: number;
}

export interface AssistantChats {
  usageDays: number;
  chats: AssistantChat[];
}

/** Assistant threads of this clinic. Someone who left the team and is now only a patient is
 *  left out: they write to the patient assistant in that same thread. */
function assistantThreadWhere(clinicId: string): Prisma.ConversationWhereInput {
  return {
    clinicId,
    kind: ConversationKind.STAFF_ASSISTANT,
    OR: [
      { userId: null },
      { user: { clinicMemberships: { none: { clinicId, role: Role.PATIENT } } } },
    ],
  };
}

/** Newest first. A thread nobody wrote in yet isn't listed. */
export async function listAssistantChats(clinicId: string): Promise<AssistantChats> {
  const since = new Date(Date.now() - USAGE_DAYS * 24 * 60 * 60_000);
  const [threads, usage] = await Promise.all([
    prisma.conversation.findMany({
      where: { ...assistantThreadWhere(clinicId), messages: { some: {} } },
      select: {
        id: true,
        channel: true,
        whatsappName: true,
        user: {
          select: {
            fullName: true,
            clinicMemberships: {
              where: { clinicId },
              select: { role: true, clinicRole: { select: { name: true } } },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { content: true, createdAt: true },
        },
      },
    }),
    prisma.$queryRaw<{ id: string; replies: number; units: number }[]>`
      SELECT s."conversationId" AS id, COUNT(*)::int AS replies,
             SUM(u."unitsCharged")::float8 AS units
      FROM "ai_usage_logs" u
      JOIN "chat_sessions" s ON s."id" = u."sessionId"
      WHERE u."clinicId" = ${clinicId}::uuid
        AND u."createdAt" >= ${since}
        AND u."kind" = 'STAFF_REPLY'
      GROUP BY s."conversationId"`,
  ]);
  const usageOf = new Map(usage.map((u) => [u.id, u]));

  const chats = threads.map((t): AssistantChat => {
    const member = t.user?.clinicMemberships[0];
    const [last] = t.messages;
    return {
      id: t.id,
      name: t.user?.fullName ?? t.whatsappName ?? "رقم واتساب سابق",
      roleLabel: member ? (member.clinicRole?.name ?? ROLE_LABELS[member.role]) : null,
      channel: t.channel,
      lastMessage: last.content,
      lastMessageAt: last.createdAt.toISOString(),
      replies: usageOf.get(t.id)?.replies ?? 0,
      units: usageOf.get(t.id)?.units ?? 0,
    };
  });
  chats.sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  return { usageDays: USAGE_DAYS, chats };
}

/** One page of a thread, or null when it isn't an assistant thread of this clinic. */
export async function getAssistantChatMessages(
  clinicId: string,
  id: string,
  before: MessagePageQuery["before"] = null
): Promise<MessagePage | null> {
  const found = await prisma.conversation.count({
    where: { AND: [{ id }, assistantThreadWhere(clinicId)] },
  });
  return found ? getMessagePage(id, null, null, { before }) : null;
}
