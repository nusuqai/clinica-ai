import "server-only";
import { randomUUID } from "node:crypto";
import { HistorySyncStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { inngest } from "@/lib/inngest/client";

/**
 * The saved state of a WhatsApp Web number's chat-history import
 * (WhatsappHistorySync, one per number), and the three things staff can do with
 * it: start a fresh 90-day sync, continue a stopped one, or stop the one
 * running. Every function takes the clinic AND the number, and only acts when
 * the number is that clinic's. The background work itself is the
 * `whatsapp-history-import` Inngest function, which reports progress here
 * after every chat.
 */

/** What the settings panel shows — plain JSON, safe to hand to the client. */
export interface HistorySyncState {
  status: HistorySyncStatus;
  totalChats: number;
  /** Chats fully imported so far. */
  doneChats: number;
  messagesImported: number;
  startedAt: string;
  finishedAt: string | null;
  /** True when a stopped/failed sync still has chats left to continue. */
  resumable: boolean;
}

export type HistorySyncMode = "fresh" | "resume";

export type HistorySyncResult =
  | { ok: true; state: HistorySyncState }
  | { ok: false; reason: "not_configured" | "error"; message?: string };

function toState(row: {
  status: HistorySyncStatus;
  chats: Prisma.JsonValue;
  totalChats: number;
  nextIndex: number;
  messagesImported: number;
  startedAt: Date;
  finishedAt: Date | null;
}): HistorySyncState {
  const unfinished =
    row.status === HistorySyncStatus.STOPPED || row.status === HistorySyncStatus.FAILED;
  return {
    status: row.status,
    totalChats: row.totalChats,
    doneChats: row.nextIndex,
    messagesImported: row.messagesImported,
    startedAt: row.startedAt.toISOString(),
    finishedAt: row.finishedAt?.toISOString() ?? null,
    // Never listed (stopped before the first step) also counts as resumable.
    resumable: unfinished && (row.chats === null || row.nextIndex < row.totalChats),
  };
}

export async function getHistorySyncState(
  clinicId: string,
  configId: string
): Promise<HistorySyncState | null> {
  const row = await prisma.whatsappHistorySync.findFirst({
    where: { clinicId, whatsappConfigId: configId },
  });
  return row ? toState(row) : null;
}

/** Whether `configId` is one of the clinic's active (linked) WhatsApp Web numbers. */
/** The number's history-upload state, or null when it isn't an active
 *  WhatsApp Web number of the clinic. */
async function evolutionNumber(clinicId: string, configId: string) {
  return prisma.whatsappConfig.findFirst({
    where: { id: configId, clinicId, provider: "EVOLUTION", unlinkedAt: null },
    select: { historyLinkedAt: true, historyUploadedAt: true },
  });
}

/**
 * Starts the import in the background. "fresh" re-plans ALL the history the
 * phone sent, with no date limit (already-imported messages are still
 * skipped); "resume" continues a stopped/failed sync from the first unfinished
 * chat. Refused while the phone is still uploading its history to Evolution
 * (lib/evolution/config.ts trackHistoryUpload): the import reads what
 * Evolution holds when it starts, so it would miss the rest.
 */
export async function startHistorySync(
  clinicId: string,
  configId: string,
  mode: HistorySyncMode,
  opts: { delaySeconds?: number } = {}
): Promise<HistorySyncResult> {
  const number = await evolutionNumber(clinicId, configId);
  if (!number) return { ok: false, reason: "not_configured" };
  if (number.historyLinkedAt && !number.historyUploadedAt) {
    return {
      ok: false,
      reason: "error",
      message: "الهاتف ما زال يرسل سجل المحادثات. انتظر حتى يكتمل ثم ابدأ المزامنة.",
    };
  }
  const current = await prisma.whatsappHistorySync.findUnique({
    where: { whatsappConfigId: configId },
  });
  if (current?.status === HistorySyncStatus.RUNNING) {
    return { ok: false, reason: "error", message: "المزامنة تعمل بالفعل." };
  }
  if (mode === "resume" && !(current && toState(current).resumable)) {
    return { ok: false, reason: "error", message: "لا توجد مزامنة سابقة غير مكتملة للمتابعة." };
  }

  const runId = randomUUID();
  const row =
    mode === "resume"
      ? await prisma.whatsappHistorySync.update({
          where: { whatsappConfigId: configId },
          data: { status: HistorySyncStatus.RUNNING, runId, error: null, finishedAt: null },
        })
      : await prisma.whatsappHistorySync.upsert({
          where: { whatsappConfigId: configId },
          create: {
            clinicId,
            whatsappConfigId: configId,
            status: HistorySyncStatus.RUNNING,
            runId,
            since: new Date(0),
          },
          update: {
            status: HistorySyncStatus.RUNNING,
            runId,
            since: new Date(0),
            chats: Prisma.DbNull,
            totalChats: 0,
            nextIndex: 0,
            messagesImported: 0,
            error: null,
            startedAt: new Date(),
            finishedAt: null,
          },
        });

  try {
    await inngest.send({
      name: "whatsapp/history.import",
      data: { clinicId, configId, runId, delaySeconds: opts.delaySeconds },
    });
  } catch (err) {
    console.error("Failed to queue WhatsApp history import:", err);
    await prisma.whatsappHistorySync.updateMany({
      where: { whatsappConfigId: configId, runId },
      data: { status: HistorySyncStatus.FAILED, error: "queue_failed" },
    });
    return { ok: false, reason: "error", message: "تعذّر بدء المزامنة." };
  }
  return { ok: true, state: toState(row) };
}

/**
 * Stops the running sync. Progress so far is kept; the background run notices
 * before its next page of messages and exits.
 */
export async function stopHistorySync(
  clinicId: string,
  configId: string
): Promise<HistorySyncResult> {
  await prisma.whatsappHistorySync.updateMany({
    where: { clinicId, whatsappConfigId: configId, status: HistorySyncStatus.RUNNING },
    data: { status: HistorySyncStatus.STOPPED },
  });
  const state = await getHistorySyncState(clinicId, configId);
  if (!state) return { ok: false, reason: "not_configured" };
  return { ok: true, state };
}

/** Whether `runId` is still the number's live, running sync. */
export async function isHistorySyncActive(configId: string, runId: string): Promise<boolean> {
  const row = await prisma.whatsappHistorySync.findUnique({
    where: { whatsappConfigId: configId },
    select: { status: true, runId: true },
  });
  return row?.status === HistorySyncStatus.RUNNING && row.runId === runId;
}
