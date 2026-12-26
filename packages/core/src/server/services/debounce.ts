import "#server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

/**
 * DB-driven message debounce — state transitions only.
 *
 * Rapid patient messages are consolidated into ONE agent reply: ingesting a message
 * stores it and only *arms* a debounce here. When its window has elapsed, the API's
 * jobs (apps/api/src/modules/jobs) claim the conversation and answer it once.
 *
 * This module owns the `ConversationProcessing` row + `Message.processedAt` /
 * `deliveryStatus` transitions. The row says when a reply is due; the queue is only
 * an alarm clock for it, so a lost job is found again by `dueReplies`. The reply
 * itself lives in agentRunner's `processDebouncedConversation`, which calls these
 * helpers. Keeping the state here (and the reply there) avoids a circular import.
 */

/** Max reply attempts before a conversation is parked as FAILED for a human. */
export const DEBOUNCE_MAX_RETRIES = (() => {
  const n = Number(process.env.DEBOUNCE_MAX_RETRIES);
  return Number.isFinite(n) && n > 0 ? n : 3;
})();

/** Constant backoff between reply retries (AI or send failure). */
const RETRY_DELAY_SECONDS = (() => {
  const n = Number(process.env.DEBOUNCE_RETRY_SECONDS);
  return Number.isFinite(n) && n > 0 ? n : 60;
})();

/** A PROCESSING row older than this is assumed crashed and is reclaimed. */
const STUCK_MINUTES = 5;

/**
 * Arms (or re-arms) the debounce for a conversation on a new answerable inbound.
 *
 * `readyAt = now + debounceSeconds` is the gate the processor claims on; storing
 * it (rather than an interval in SQL) keeps per-clinic windows out of the hot
 * query and makes a clinic's live debounce change take effect on the next
 * message. Each new message resets the window AND clears any pending retry/
 * failure — a fresh message is fresh intent and deserves a full set of attempts.
 */
export async function armDebounce(
  conversationId: string,
  clinicId: string,
  wasVoice: boolean,
  debounceSeconds: number
): Promise<void> {
  const now = new Date();
  const readyAt = new Date(now.getTime() + debounceSeconds * 1000);
  await prisma.conversationProcessing.upsert({
    where: { conversationId },
    create: {
      conversationId,
      clinicId,
      status: "PENDING",
      lastInboundAt: now,
      readyAt,
      lastInboundWasVoice: wasVoice,
    },
    update: {
      status: "PENDING",
      lastInboundAt: now,
      readyAt,
      lastInboundWasVoice: wasVoice,
      retryCount: 0,
      nextRetryAt: null,
      lastError: null,
    },
  });
}

/** One conversation handed to the processor by {@link claimConversation}. */
export interface ClaimedConversation {
  conversationId: string;
  clinicId: string;
  lastInboundWasVoice: boolean;
  retryCount: number;
}

/** Due: its window has elapsed and so has any retry backoff, or a crashed run left
 *  it PROCESSING. */
function dueWhere(now: Date): Prisma.ConversationProcessingWhereInput {
  return {
    OR: [
      {
        status: "PENDING",
        readyAt: { lte: now },
        OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
      },
      {
        status: "PROCESSING",
        claimedAt: { lt: new Date(now.getTime() - STUCK_MINUTES * 60_000) },
      },
    ],
  };
}

/**
 * Takes a conversation to answer it, or returns null when it isn't due (a newer
 * message moved the window) or someone else has it. A single conditional UPDATE, so
 * two workers can never both get it.
 */
export async function claimConversation(
  conversationId: string
): Promise<ClaimedConversation | null> {
  const now = new Date();
  const { count } = await prisma.conversationProcessing.updateMany({
    where: { conversationId, ...dueWhere(now) },
    data: { status: "PROCESSING", claimedAt: now },
  });
  if (count === 0) return null;
  return prisma.conversationProcessing.findUnique({
    where: { conversationId },
    select: { conversationId: true, clinicId: true, lastInboundWasVoice: true, retryCount: true },
  });
}

/** When the conversation's next reply attempt is due, or null when none is waiting. */
export async function nextReplyAt(conversationId: string): Promise<Date | null> {
  const row = await prisma.conversationProcessing.findUnique({
    where: { conversationId },
    select: { status: true, readyAt: true, nextRetryAt: true },
  });
  if (row?.status !== "PENDING") return null;
  return row.nextRetryAt && row.nextRetryAt > row.readyAt ? row.nextRetryAt : row.readyAt;
}

/** Conversations due for a reply, longest-waiting first: the safety net for jobs that
 *  were lost or never made. */
export async function dueReplies(limit: number): Promise<string[]> {
  const rows = await prisma.conversationProcessing.findMany({
    where: dueWhere(new Date()),
    orderBy: { readyAt: "asc" },
    take: limit,
    select: { conversationId: true },
  });
  return rows.map((r) => r.conversationId);
}

/**
 * Marks exactly these inbound messages as answered. Called with the snapshot of
 * ids the agent actually consolidated — a message that arrived mid-run is NOT in
 * the list, so it stays unprocessed and gets its own reply.
 */
export async function markMessagesProcessed(messageIds: string[]): Promise<void> {
  if (messageIds.length === 0) return;
  await prisma.message.updateMany({
    where: { id: { in: messageIds } },
    data: { processedAt: new Date() },
  });
}

/**
 * Finalizes a conversation after a successful reply (or a deliberate no-reply):
 * back to IDLE, ready for the next burst.
 *
 * The `status: "PROCESSING"` guard is the race fix: if a message arrived while
 * we were working, its `armDebounce` already set the row back to PENDING, so this
 * update matches nothing and the new PENDING state (which triggers the next reply)
 * is preserved. No message is ever stranded.
 */
export async function finalizeIdle(conversationId: string): Promise<void> {
  await prisma.conversationProcessing.updateMany({
    where: { conversationId, status: "PROCESSING" },
    data: {
      status: "IDLE",
      claimedAt: null,
      retryCount: 0,
      nextRetryAt: null,
      lastError: null,
    },
  });
}

/**
 * Finalizes after work completes, but requeues instead of idling when the
 * conversation still has unanswered inbound messages — e.g. the resume path
 * re-delivered an old reply yet a newer message had arrived before the claim, or
 * a burst message slipped in. Keeps the PROCESSING guard so a concurrent
 * armDebounce (which already set PENDING) is never clobbered.
 */
export async function finalizeIdleOrRequeue(conversationId: string): Promise<void> {
  const remaining = await prisma.message.count({
    where: { conversationId, senderType: "USER", processedAt: null },
  });
  if (remaining === 0) {
    await finalizeIdle(conversationId);
    return;
  }
  await prisma.conversationProcessing.updateMany({
    where: { conversationId, status: "PROCESSING" },
    data: {
      status: "PENDING",
      readyAt: new Date(), // answer the leftovers right away
      claimedAt: null,
      retryCount: 0,
      nextRetryAt: null,
      lastError: null,
    },
  });
}

/**
 * Records a failed reply attempt and either schedules a retry (constant backoff)
 * or parks the conversation as FAILED once attempts are exhausted. Same
 * PROCESSING guard as {@link finalizeIdle}: if a newer message re-armed the row
 * to PENDING mid-run, we don't clobber it.
 *
 * Returns the outcome so the caller can escalate on terminal failure.
 */
export async function scheduleRetryOrFail(
  conversationId: string,
  currentRetryCount: number,
  error: string
): Promise<"retry" | "failed"> {
  const next = currentRetryCount + 1;
  if (next >= DEBOUNCE_MAX_RETRIES) {
    await prisma.conversationProcessing.updateMany({
      where: { conversationId, status: "PROCESSING" },
      data: {
        status: "FAILED",
        retryCount: next,
        lastError: error.slice(0, 1000),
        claimedAt: null,
      },
    });
    return "failed";
  }
  await prisma.conversationProcessing.updateMany({
    where: { conversationId, status: "PROCESSING" },
    data: {
      status: "PENDING",
      retryCount: next,
      nextRetryAt: new Date(Date.now() + RETRY_DELAY_SECONDS * 1000),
      lastError: error.slice(0, 1000),
      claimedAt: null,
    },
  });
  return "retry";
}
