import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import { Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import { SENDER_TICK_SEC } from "@clinica/core/lib/campaigns/shared";
import { ProcessorsService } from "./processors.service";
import { QueuesService, type QueueName, type Sweep } from "../../core/queue/queues.service";
import { onceUntilReady, redisPrefix, workerConnection } from "../../core/redis/redis";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

const SWEEP_EVERY: Record<Sweep, number> = {
  "sweep-replies": 30 * SECOND,
  "sweep-history": 10 * SECOND,
  "sweep-campaigns": SENDER_TICK_SEC * SECOND,
  "sweep-alerts": MINUTE,
  "sweep-reports": MINUTE,
  "sweep-appointments": 15 * MINUTE,
  "sweep-housekeeping": 60 * MINUTE,
};
/** Redis may lose the schedules (a wipe, a new server); put back what is missing. */
const CHECK_SCHEDULES_MS = MINUTE;
/** Longest wait for running jobs on shutdown. Give the container a little more
 *  (`stop_grace_period`), or it is killed in the middle of a reply. */
const CLOSE_TIMEOUT_MS = 100 * SECOND;

export const jobsEnabled = () => process.env.JOBS_ENABLED !== "false";

/** Runs the queued jobs and keeps the sweeps going, inside the API process. */
@Injectable()
export class WorkersService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger("Jobs");
  private connection: Redis | null = null;
  private workers: Worker[] = [];
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly queues: QueuesService,
    private readonly processors: ProcessorsService
  ) {}

  /** Doesn't wait for Redis: signing in and the rest of the API work without it. */
  onApplicationBootstrap() {
    if (!jobsEnabled()) {
      this.logger.warn("JOBS_ENABLED=false: nothing is processed by this server");
      return;
    }
    const p = this.processors;
    this.connection = workerConnection();
    const onError = onceUntilReady(this.connection, (reason) =>
      this.logger.error(`workers lost Redis: ${reason}`)
    );
    this.connection.on("error", onError);

    const work = (name: QueueName, concurrency: number, run: (job: Job) => Promise<unknown>) => {
      const worker = new Worker(name, run, {
        connection: this.connection!,
        prefix: redisPrefix(),
        concurrency,
      });
      worker.on("error", onError);
      worker.on("failed", (job, e) => {
        // The id and the reason only: job data holds patients' messages.
        const attempt = job
          ? `${job.id} (attempt ${job.attemptsMade}/${job.opts.attempts ?? 1})`
          : "";
        this.logger.error(`${name} ${attempt} failed: ${e.stack ?? e.message}`);
      });
      this.workers.push(worker);
    };

    // Mostly waiting (on OpenAI, WhatsApp), so many at once cost little.
    work("inbound", 50, (job) => p.inbound(job));
    work("replies", 25, (job) => p.reply(job));
    work("transcripts", 5, (job) => p.transcript(job));
    work("automations", 10, (job) => p.automation(job));
    work("history", 3, (job) => p.history(job));
    work("sweep-replies", 1, () => p.overdueReplies());
    work("sweep-history", 1, () => p.pendingHistory());
    work("sweep-campaigns", 1, () => p.campaigns());
    work("sweep-alerts", 1, () => p.staffAlerts());
    work("sweep-reports", 1, () => p.dataReports());
    work("sweep-appointments", 1, () => p.appointments());
    work("sweep-housekeeping", 1, () => p.housekeeping());

    void this.ensureSchedules();
    this.timer = setInterval(() => void this.ensureSchedules(), CHECK_SCHEDULES_MS);
  }

  /** Lets running jobs finish. Whatever is cut off anyway is run again later. */
  async onModuleDestroy() {
    clearInterval(this.timer);
    this.processors.stop();
    if (!this.connection) return;
    let timeout: NodeJS.Timeout | undefined;
    await Promise.race([
      Promise.allSettled(this.workers.map((w) => w.close(this.connection!.status !== "ready"))),
      new Promise((resolve) => (timeout = setTimeout(resolve, CLOSE_TIMEOUT_MS))),
    ]);
    clearTimeout(timeout);
    this.connection.disconnect();
  }

  private async ensureSchedules() {
    for (const [sweep, every] of Object.entries(SWEEP_EVERY) as [Sweep, number][]) {
      try {
        const queue = this.queues.get(sweep);
        const current = await queue.getJobScheduler(sweep);
        if (current && Number(current.every) === every) continue;
        // One at a time across servers too: two alert sweeps at once would send twice.
        await queue.setGlobalConcurrency(1);
        await queue.upsertJobScheduler(sweep, { every }, { name: sweep });
      } catch (e) {
        this.logger.warn(`could not schedule ${sweep}: ${e instanceof Error ? e.message : e}`);
        return; // Redis is away; the next check tries again
      }
    }
  }
}
