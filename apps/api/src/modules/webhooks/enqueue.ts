import { Logger, ServiceUnavailableException } from "@nestjs/common";
import type { InboundJob, QueuesService } from "../../core/queue/queues.service";

const logger = new Logger("Webhooks");

/** Saying 200 means the message is ours now, so only say it once it is stored.
 *  Anything else makes the provider deliver it again later. */
export async function enqueue(queues: QueuesService, jobs: InboundJob[]): Promise<{ ok: true }> {
  try {
    await queues.addInbound(jobs);
  } catch (e) {
    logger.error(`${jobs.length} event(s) not stored: ${e instanceof Error ? e.message : e}`);
    throw new ServiceUnavailableException();
  }
  return { ok: true };
}
