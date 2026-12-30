import "#server-only";
import { AiAgentBranchAccess, AiAgentScope, type Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import type { AgentSeat } from "../../agent/types";
import { onDutyAgentIn, type OnDutyAgent } from "./aiAgents";
import { ok, err, type Result } from "./_result";

/**
 * WHICH AI AGENT ANSWERS A MESSAGE. In order:
 *
 *  1. The number the message came to has NUMBERS agents → its agent on shift.
 *     It works for the number's branch (if the number has one).
 *  2. The clinic has branch routing on (Clinic.branchRouting) → the chat is
 *     either with a branch (Conversation.routedBranchId) and that branch's
 *     BRANCHES agent answers, or with the RECEPTION agent, which answers
 *     general questions and hands the patient over (transfer_to_branch). A
 *     returning patient whose chat was never routed starts at their home branch.
 *  3. Otherwise → the clinic's general (CLINIC) agent on shift.
 *
 * Whoever is picked but off shift (or nobody is linked) → no agent: the AI
 * stays silent and the chat is escalated to the staff. There is no fall back
 * to another pool.
 *
 * While routed, every message of the chat on a routing number is tagged with
 * the branch (Message.branchId) so that branch's staff see it in the inbox, as
 * if it came through one of their numbers (lib/inbox-scope.ts).
 */

export interface ResolvedAgent {
  agent: OnDutyAgent;
  seat: AgentSeat;
}

type BranchRef = { id: string; name: string };

const linkedToNumber = (numberId: string): Prisma.AiAgentWhereInput => ({
  scope: AiAgentScope.NUMBERS,
  numbers: { some: { whatsappConfigId: numberId } },
});

const linkedToBranch = (branchId: string): Prisma.AiAgentWhereInput => ({
  scope: AiAgentScope.BRANCHES,
  branches: { some: { branchId } },
});

/** Whether the number has agents of its own (active or not — a linked number
 *  whose agent is off stays silent rather than falling back). */
async function numberHasAgents(numberId: string): Promise<boolean> {
  return (await prisma.aiAgentNumber.count({ where: { whatsappConfigId: numberId } })) > 0;
}

/** The agent to answer this turn, and where it sits; null = nobody on shift. */
export async function resolveReplyAgent(args: {
  clinicId: string;
  conversationId: string;
  numberId: string | null;
  /** The patient (Profile id) when known — for routing a returning patient. */
  patientId: string | null;
}): Promise<ResolvedAgent | null> {
  const { clinicId, conversationId, numberId } = args;

  // 1) The number's own agents.
  if (numberId && (await numberHasAgents(numberId))) {
    const [agent, number] = await Promise.all([
      onDutyAgentIn(clinicId, linkedToNumber(numberId)),
      prisma.whatsappConfig.findUnique({
        where: { id: numberId },
        select: { branch: { select: { id: true, name: true } } },
      }),
    ]);
    if (!agent) return null;
    const homeBranch = number?.branch ?? null;
    return {
      agent,
      seat: {
        kind: "number",
        homeBranch,
        ownBranchOnly: !!homeBranch && agent.branchAccess === AiAgentBranchAccess.OWN_BRANCH,
        routing: false,
      },
    };
  }

  // 2) Branch routing.
  const state = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      routedAt: true,
      routedBranch: { select: { id: true, name: true, isActive: true } },
      clinic: { select: { branchRouting: true } },
    },
  });
  if (state?.clinic.branchRouting) {
    let branch: BranchRef | null =
      state.routedBranch && state.routedBranch.isActive
        ? { id: state.routedBranch.id, name: state.routedBranch.name }
        : null;
    if (!branch && !state.routedAt && args.patientId) {
      branch = await routeToHomeBranch(clinicId, conversationId, args.patientId);
    }
    if (branch) {
      const agent = await onDutyAgentIn(clinicId, linkedToBranch(branch.id));
      if (!agent) return null;
      return {
        agent,
        seat: {
          kind: "branch",
          homeBranch: branch,
          ownBranchOnly: agent.branchAccess === AiAgentBranchAccess.OWN_BRANCH,
          routing: true,
        },
      };
    }
    const agent = await onDutyAgentIn(clinicId, { scope: AiAgentScope.RECEPTION });
    if (!agent) return null;
    return {
      agent,
      seat: { kind: "reception", homeBranch: null, ownBranchOnly: false, routing: true },
    };
  }

  // 3) The general agents.
  const agent = await onDutyAgentIn(clinicId, { scope: AiAgentScope.CLINIC });
  if (!agent) return null;
  return {
    agent,
    seat: { kind: "general", homeBranch: null, ownBranchOnly: false, routing: false },
  };
}

/** First message of a never-routed chat from a patient with a home branch that
 *  has an agent: the chat starts there. Recorded, so it happens only once. */
async function routeToHomeBranch(
  clinicId: string,
  conversationId: string,
  patientId: string
): Promise<BranchRef | null> {
  const member = await prisma.clinicMember.findUnique({
    where: { userId_clinicId: { userId: patientId, clinicId } },
    select: { homeBranch: { select: { id: true, name: true, isActive: true } } },
  });
  const home = member?.homeBranch;
  if (!home?.isActive) return null;
  const hasAgent = await prisma.aiAgent.count({
    where: { clinicId, isActive: true, ...linkedToBranch(home.id) },
  });
  if (!hasAgent) return null;
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { routedBranchId: home.id, routedAt: new Date() },
  });
  return { id: home.id, name: home.name };
}

/** Active branches with at least one active branch agent — where a chat can be
 *  routed to. */
export async function routableBranches(clinicId: string): Promise<BranchRef[]> {
  return prisma.branch.findMany({
    where: {
      clinicId,
      isActive: true,
      aiAgents: { some: { agent: { isActive: true, scope: AiAgentScope.BRANCHES } } },
    },
    orderBy: [{ isMain: "desc" }, { name: "asc" }],
    select: { id: true, name: true },
  });
}

/**
 * Hands the chat to `branchId`'s agents, or back to reception (null). Used by
 * the transfer_to_branch tool and the inbox's «move to branch». The branch must
 * be routable (active, with an agent).
 */
export async function routeConversation(
  clinicId: string,
  conversationId: string,
  branchId: string | null
): Promise<Result<{ branch: BranchRef | null }>> {
  let branch: BranchRef | null = null;
  if (branchId) {
    branch = (await routableBranches(clinicId)).find((b) => b.id === branchId) ?? null;
    if (!branch) return err("هذا الفرع غير متاح للتحويل");
  }
  const { count } = await prisma.conversation.updateMany({
    where: { id: conversationId, clinicId },
    data: { routedBranchId: branch?.id ?? null, routedAt: new Date() },
  });
  if (count === 0) return err("المحادثة غير موجودة");
  return ok({ branch });
}

/**
 * The branch to tag a new message of this chat with (Message.branchId): the
 * routed branch, while the clinic routes and the message goes through a number
 * that has no agents of its own. Null otherwise.
 */
export async function routedBranchTag(
  conversationId: string,
  numberId: string | null
): Promise<string | null> {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { routedBranchId: true, clinic: { select: { branchRouting: true } } },
  });
  if (!conv?.routedBranchId || !conv.clinic.branchRouting) return null;
  if (numberId && (await numberHasAgents(numberId))) return null;
  return conv.routedBranchId;
}

/** For the inbox: who holds a routed chat right now (branch routing only). */
export interface ConversationRouting {
  enabled: boolean;
  branch: BranchRef | null;
  branches: BranchRef[];
}

export async function getConversationRouting(
  clinicId: string,
  conversationId: string
): Promise<ConversationRouting> {
  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, clinicId },
    select: {
      routedBranch: { select: { id: true, name: true } },
      clinic: { select: { branchRouting: true } },
    },
  });
  if (!conv?.clinic.branchRouting) return { enabled: false, branch: null, branches: [] };
  return {
    enabled: true,
    branch: conv.routedBranch,
    branches: await routableBranches(clinicId),
  };
}
