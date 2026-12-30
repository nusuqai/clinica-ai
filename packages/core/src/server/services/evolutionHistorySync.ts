import "#server-only";
import { randomUUID } from "node:crypto";
import { HistorySyncStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { listDirectChats, listSavedContactNames } from "../../lib/evolution/client";
import { getWhatsappTransportById } from "../../lib/whatsapp/transport";
import { importChatHistory } from "./evolutionSync";

/**
 * The saved state of a WhatsApp Web number's chat-history import
 * (WhatsappHistorySync, one per number), and the three things staff can do with
 * it: start a fresh full sync, continue a stopped one, or stop the one
 * running. Every function takes the clinic AND the number, and only acts when
 * the number is that clinic's. Starting one only marks the row RUNNING: the API's
 * jobs (apps/api/src/modules/jobs) pick up every RUNNING row within seconds and call
 * `runHistorySync`, which reports progress here after every chat.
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
  mode: HistorySyncMode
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
async function isHistorySyncActive(configId: string, runId: string): Promise<boolean> {
  const row = await prisma.whatsappHistorySync.findUnique({
    where: { whatsappConfigId: configId },
    select: { status: true, runId: true },
  });
  return row?.status === HistorySyncStatus.RUNNING && row.runId === runId;
}

// ─── The import itself ──────────────────────────────────────────────────────

/** One sync to run: a number, and the run allowed to write its progress. */
export interface HistorySyncRun {
  clinicId: string;
  configId: string;
  runId: string;
}

/** Every sync that should be running now, including ones a restart cut short. */
export async function runningHistorySyncs(): Promise<HistorySyncRun[]> {
  const rows = await prisma.whatsappHistorySync.findMany({
    where: { status: HistorySyncStatus.RUNNING },
    select: { clinicId: true, whatsappConfigId: true, runId: true },
  });
  return rows.map((r) => ({ clinicId: r.clinicId, configId: r.whatsappConfigId, runId: r.runId }));
}

/** The writes of a run apply only while it is the live one, so a stale run can't
 *  clobber a newer sync's progress. */
const liveRun = ({ configId, runId }: HistorySyncRun) => ({
  whatsappConfigId: configId,
  runId,
  status: HistorySyncStatus.RUNNING,
});

export async function failHistorySync(run: HistorySyncRun, error: string): Promise<void> {
  await prisma.whatsappHistorySync.updateMany({
    where: liveRun(run),
    data: { status: HistorySyncStatus.FAILED, error: error.slice(0, 500) },
  });
}

/**
 * Imports one WhatsApp Web number's 1:1 chats into the inbox. A
 * patient who already has a conversation with the clinic — through another of its
 * numbers — gets these messages merged into it, ordered by their real time.
 *
 *  - the chat list is fixed on the first run and saved, so a resumed sync walks
 *    the same chats;
 *  - progress is saved after every chat, so a stop or a crash loses at most the
 *    chat in progress — and redoing that chat is harmless, messages are
 *    deduplicated by WhatsApp id;
 *  - "stop" (the row is no longer this live run) and `interrupted` (the server is
 *    shutting down; the row stays RUNNING, to be continued) are checked before each
 *    page of messages, so both take effect within seconds.
 */
export async function runHistorySync(
  run: HistorySyncRun,
  interrupted: () => boolean = () => false
): Promise<void> {
  const { clinicId, configId, runId } = run;
  const row = await prisma.whatsappHistorySync.findFirst({ where: liveRun(run) });
  if (!row) return;
  const transport = await getWhatsappTransportById(clinicId, configId);
  if (transport?.provider !== "EVOLUTION") return failHistorySync(run, "not_evolution");

  let chats = row.chats as string[] | null;
  if (!chats) {
    chats = await listDirectChats(transport.instanceName);
    await prisma.whatsappHistorySync.updateMany({
      where: liveRun(run),
      data: { chats, totalChats: chats.length },
    });
  }

  // Names the clinic saved in its phone. Best-effort: without them the sync still
  // imports, with profile names.
  const savedNames = await listSavedContactNames(transport.instanceName).catch((err) => {
    console.error("[wa] could not load saved contact names:", err);
    return {} as Record<string, string>;
  });

  for (let i = row.nextIndex; i < chats.length; i++) {
    const { written, complete } = await importChatHistory(
      clinicId,
      configId,
      transport.instanceName,
      chats[i],
      row.since,
      async () => !interrupted() && (await isHistorySyncActive(configId, runId)),
      savedNames[chats[i]] ?? null
    );
    // Count what was written even if stopped mid-chat; only a finished chat moves
    // the resume point forward.
    await prisma.whatsappHistorySync.updateMany({
      where: { whatsappConfigId: configId, runId },
      data: {
        messagesImported: { increment: written },
        ...(complete ? { nextIndex: i + 1 } : {}),
      },
    });
    if (!complete) return;
  }
  await prisma.whatsappHistorySync.updateMany({
    where: liveRun(run),
    data: { status: HistorySyncStatus.COMPLETED, finishedAt: new Date() },
  });
}
