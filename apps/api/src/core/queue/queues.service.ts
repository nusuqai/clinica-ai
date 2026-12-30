import { createHash } from "node:crypto";
import { Injectable, Logger, type OnApplicationShutdown } from "@nestjs/common";
import { Queue, type JobsOptions } from "bullmq";
import type { EvolutionRecord } from "@clinica/core/lib/evolution/inbound";
import type { InboundEnvelope } from "@clinica/core/lib/meta/whatsapp-inbound";
import type { DeliveryUpdate } from "@clinica/core/lib/whatsapp/status";
import type { Automation } from "@clinica/core/server/services/automations";
import type { HistorySyncRun } from "@clinica/core/server/services/evolutionHistorySync";
import { onceUntilReady, producerConnection, redisPrefix } from "../redis/redis";

/** The clinic number an event came in on. Never its access token: the worker looks
 *  that up again, so no secret is stored in Redis. */
export interface NumberRef {
  clinicId: string;
  configId: string;
}

export type InboundJob = NumberRef &
  /** `lidStripped`: see EvolutionRecord. */
  (
    | { kind: "patient"; envelope: InboundEnvelope; lidStripped?: boolean }
    /** Sent by staff from the clinic's own phone (or an echo of our own send). */
    | { kind: "phone"; record: EvolutionRecord }
    /** How far a message we sent has got: delivered, read, failed. */
    | { kind: "status"; update: DeliveryUpdate }
    /** A contact stopped or resumed marketing messages in WhatsApp itself. */
    | { kind: "preference"; phone: string; stop: boolean }
    /** A phone was linked to the number. */
    | { kind: "linked" }
    /** Its phone was logged out, or WhatsApp banned it. */
    | { kind: "unlinked" }
  );

export interface ReplyJob {
  conversationId: string;
}

export interface TranscriptJob {
  messageId: string;
}

export type WorkQueue = "inbound" | "replies" | "transcripts" | "automations" | "history";
/** Repeating checks, each on a queue of its own so that a slow one holds up no other. */
export type Sweep =
  | "sweep-replies"
  | "sweep-history"
  | "sweep-campaigns"
  | "sweep-alerts"
  | "sweep-reports"
  | "sweep-appointments"
  | "sweep-housekeeping";
export type QueueName = WorkQueue | Sweep;

const DAY_S = 24 * 60 * 60;
/** Longer than this and the caller is told to come back later. */
const ENQUEUE_TIMEOUT_MS = 5000;
/** One automation every 3 s per clinic: at most 20 a minute. */
const AUTOMATION_SPACING_MS = 3000;

const once: JobsOptions = { removeOnComplete: true, removeOnFail: true };

const OPTIONS: Record<QueueName, JobsOptions> = {
  // The only queue whose jobs exist nowhere else, so its failures are kept to look at.
  inbound: {
    attempts: 5,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: true,
    removeOnFail: { age: 7 * DAY_S },
  },
  // Retries are the conversation's own (services/debounce.ts), not the job's.
  replies: once,
  transcripts: { ...once, attempts: 3, backoff: { type: "exponential", delay: 5000 } },
  automations: { ...once, attempts: 3, backoff: { type: "exponential", delay: 15_000 } },
  history: { ...once, attempts: 3, backoff: { type: "exponential", delay: 30_000 } },
  // A failed run isn't repeated: the next one is due soon anyway.
  "sweep-replies": once,
  "sweep-history": once,
  "sweep-campaigns": once,
  "sweep-alerts": once,
  "sweep-reports": once,
  "sweep-appointments": once,
  "sweep-housekeeping": once,
};

/**
 * Puts work on the queues. Postgres stays the record of what is due (replies,
 * reminders, imports) and Redis only schedules it, so every job here can be made again
 * by a sweep. The exception is a WhatsApp message that was received but not saved yet.
 *
 * Job ids are what make a repeat harmless: adding an id that is already queued does
 * nothing. They may not contain ":".
 */
@Injectable()
export class QueuesService implements OnApplicationShutdown {
  private readonly logger = new Logger("Jobs");
  private readonly connection = producerConnection();
  private readonly queues: Record<QueueName, Queue>;

  constructor() {
    const onError = onceUntilReady(this.connection, (reason) =>
      this.logger.error(`Redis unreachable: ${reason}`)
    );
    this.connection.on("error", onError);
    const make = (name: QueueName) => {
      const queue = new Queue(name, {
        connection: this.connection,
        prefix: redisPrefix(),
        defaultJobOptions: OPTIONS[name],
      });
      queue.on("error", onError);
      return [name, queue] as const;
    };
    this.queues = Object.fromEntries((Object.keys(OPTIONS) as QueueName[]).map(make)) as Record<
      QueueName,
      Queue
    >;
  }

  /** After the workers and the HTTP server, which both still add jobs while closing. */
  async onApplicationShutdown() {
    this.connection.disconnect();
    await Promise.allSettled(Object.values(this.queues).map((q) => q.close()));
  }

  get(name: QueueName): Queue {
    return this.queues[name];
  }

  /** Rejects when the events couldn't be stored; the provider then sends them again. */
  async addInbound(jobs: InboundJob[]): Promise<void> {
    if (jobs.length === 0) return;
    await withTimeout(
      this.queues.inbound.addBulk(
        jobs.map((data) => ({ name: data.kind, data, opts: { jobId: inboundJobId(data) } }))
      )
    );
  }

  /** Wakes a worker when the conversation's reply is due. */
  async addReply(conversationId: string, due: Date): Promise<void> {
    await withTimeout(
      this.queues.replies.add("reply", { conversationId } satisfies ReplyJob, {
        // One per due time: each new message moves it, and the older alarms find
        // nothing to do.
        jobId: `r-${conversationId}-${due.getTime()}`,
        delay: Math.max(0, due.getTime() - Date.now()),
      })
    );
  }

  /** Replies whose alarm was lost. */
  async addOverdueReplies(conversationIds: string[]): Promise<void> {
    await this.queues.replies.addBulk(
      conversationIds.map((conversationId) => ({
        name: "reply",
        data: { conversationId } satisfies ReplyJob,
        opts: { jobId: `r-${conversationId}-overdue` },
      }))
    );
  }

  /** Staff voice notes to write down. */
  async addTranscripts(messageIds: string[]): Promise<void> {
    if (messageIds.length === 0) return;
    await withTimeout(
      this.queues.transcripts.addBulk(
        messageIds.map((messageId) => ({
          name: "transcribe",
          data: { messageId } satisfies TranscriptJob,
          opts: { jobId: `t-${messageId}` },
        }))
      )
    );
  }

  /** Spaced out per clinic, so a busy one can't exceed its WhatsApp limits. */
  async addAutomations(due: Automation[]): Promise<void> {
    const position = new Map<string, number>();
    await this.queues.automations.addBulk(
      due.map((data) => {
        const i = position.get(data.clinicId) ?? 0;
        position.set(data.clinicId, i + 1);
        return {
          name: data.purpose,
          data,
          opts: { jobId: `a-${data.purpose}-${data.subjectId}`, delay: i * AUTOMATION_SPACING_MS },
        };
      })
    );
  }

  /** The id is the clinic's, so its numbers import one at a time: two imports could
   *  otherwise both create the conversation of a patient they share. */
  async addHistory(runs: HistorySyncRun[]): Promise<void> {
    await this.queues.history.addBulk(
      runs.map((data) => ({ name: "import", data, opts: { jobId: `h-${data.clinicId}` } }))
    );
  }
}

/** Only a message must not be handled twice; the rest changes nothing the second time. */
function inboundJobId(job: InboundJob): string | undefined {
  if (job.kind !== "phone" && job.kind !== "patient") return undefined;
  const { messageId } = job.kind === "phone" ? job.record.envelope : job.envelope;
  const key = `${job.configId}|${job.kind}|${messageId}`;
  return `m-${createHash("sha256").update(key).digest("hex").slice(0, 40)}`;
}

function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Redis did not answer in time")), ENQUEUE_TIMEOUT_MS);
  });
  // Losing the race must not leave a rejection nobody handles.
  work.catch(() => {});
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}
