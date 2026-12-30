import "#server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import type { ClinicContext } from "./auth-context";

/**
 * Which messages a team member may see in the inbox.
 *
 *  - `null` — everything: clinic ADMINs, platform admins, and staff with no
 *    branch limit. They see every number (clinic-level and every branch's),
 *    plus website chats and messages from before numbers were tracked.
 *  - `{ numberIds, clinicNumberIds, branchIds }` — a branch-limited staff
 *    member: only messages that went through a number of one of their branches,
 *    through a clinic-level number (one with no branch) while the chat was with
 *    no branch, or that were tagged with one of their branches by branch routing
 *    (Message.branchId — the chat was with that branch's AI agent,
 *    server/services/agentRouting.ts). A conversation shows up when it has at
 *    least one such message, and only those messages show in it. Other branches'
 *    numbers and routed messages, website chats and messages from before numbers
 *    were tracked are hidden. A member left with no branch sees nothing.
 *
 * The database enforces the same rule for browser reads (RLS on `messages` /
 * `conversations`, migrations 20261115000001, 20261228000001, 20261230000002) — this is the
 * server-side mirror for Prisma, which connects as the table owner and
 * bypasses RLS.
 */
export type InboxNumberScope = {
  /** Their branches' numbers. */
  numberIds: readonly string[];
  /** The clinic-level numbers: theirs too, except what was routed to another branch. */
  clinicNumberIds: readonly string[];
  branchIds: readonly string[];
} | null;

export async function inboxNumberScope(ctx: ClinicContext): Promise<InboxNumberScope> {
  return branchInboxScope(ctx.clinic.id, ctx.branchIds);
}

/** The scope of a member limited to `branchIds` (null = no limit). */
export async function branchInboxScope(
  clinicId: string,
  branchIds: readonly string[] | null
): Promise<InboxNumberScope> {
  if (branchIds === null) return null;
  if (branchIds.length === 0) return { numberIds: [], clinicNumberIds: [], branchIds: [] };
  const rows = await prisma.whatsappConfig.findMany({
    where: { clinicId, OR: [{ branchId: { in: [...branchIds] } }, { branchId: null }] },
    select: { id: true, branchId: true },
  });
  return {
    numberIds: rows.filter((r) => r.branchId !== null).map((r) => r.id),
    clinicNumberIds: rows.filter((r) => r.branchId === null).map((r) => r.id),
    branchIds: [...branchIds],
  };
}

/** Messages the scope may see. */
export function messageScopeWhere(scope: InboxNumberScope | undefined): Prisma.MessageWhereInput {
  if (scope == null) return {};
  return {
    OR: [
      { whatsappConfigId: { in: [...scope.numberIds] } },
      { whatsappConfigId: { in: [...scope.clinicNumberIds] }, branchId: null },
      { branchId: { in: [...scope.branchIds] } },
    ],
  };
}

/** Conversations the scope may see: at least one visible message. */
export function conversationScopeWhere(
  scope: InboxNumberScope | undefined
): Prisma.ConversationWhereInput {
  return scope == null ? {} : { messages: { some: messageScopeWhere(scope) } };
}

/**
 * The numbers a member may send from in this conversation (undefined = any):
 * their branches' numbers and the clinic-level ones, plus the numbers a chat
 * routed to their branch went through. With
 * no conversation: across every chat routed to their branches (the inbox's
 * number picker, which serves whichever chat is open).
 */
export async function sendableNumberIds(
  scope: InboxNumberScope,
  conversationId: string | null
): Promise<string[] | undefined> {
  if (scope === null) return undefined;
  const own = [...scope.numberIds, ...scope.clinicNumberIds];
  if (scope.branchIds.length === 0) return own;
  const routed = await prisma.whatsappConfig.findMany({
    where: {
      messages: {
        some: { branchId: { in: [...scope.branchIds] }, ...(conversationId && { conversationId }) },
      },
    },
    select: { id: true },
  });
  return [...new Set([...own, ...routed.map((n) => n.id)])];
}
/** Whether `conversationId` is in the clinic and visible to `ctx` — the guard
 *  every inbox action on a conversation runs before touching it. */
export async function canAccessConversation(
  ctx: ClinicContext,
  conversationId: string
): Promise<boolean> {
  const scope = await inboxNumberScope(ctx);
  const n = await prisma.conversation.count({
    where: { id: conversationId, clinicId: ctx.clinic.id, ...conversationScopeWhere(scope) },
  });
  return n > 0;
}

/** Whether a single message is visible to `ctx` (its conversation's part they may see). */
export async function canAccessMessage(ctx: ClinicContext, messageId: string): Promise<boolean> {
  const scope = await inboxNumberScope(ctx);
  const n = await prisma.message.count({
    where: { id: messageId, clinicId: ctx.clinic.id, ...messageScopeWhere(scope) },
  });
  return n > 0;
}
