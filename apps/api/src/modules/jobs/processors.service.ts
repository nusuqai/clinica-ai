import { Injectable, Logger } from "@nestjs/common";
import type { Job } from "bullmq";
import { adoptLinkedPhone } from "@clinica/core/lib/evolution/config";
import { getInstanceOwner } from "@clinica/core/lib/evolution/client";
import { getWhatsappTransportById } from "@clinica/core/lib/whatsapp/transport";
import { processDebouncedConversation } from "@clinica/core/server/services/agentRunner";
import {
  runAppointmentSweep,
  sendAutomation,
  type Automation,
} from "@clinica/core/server/services/automations";
import { claimConversation, dueReplies, nextReplyAt } from "@clinica/core/server/services/debounce";
import {
  failHistorySync,
  runHistorySync,
  runningHistorySyncs,
  type HistorySyncRun,
} from "@clinica/core/server/services/evolutionHistorySync";
import { recordPhoneMessage } from "@clinica/core/server/services/evolutionSync";
import { runDataReportSweep } from "@clinica/core/server/services/exports/delivery";
import { purgeOldRecords } from "@clinica/core/server/services/housekeeping";
import {
  failStaffVoice,
  pendingStaffVoices,
  transcribeStaffVoice,
} from "@clinica/core/server/services/staffReplies";
import { runStaffAlertSweep } from "@clinica/core/server/services/staff/notifications";
import { processInboundWhatsApp } from "@clinica/core/server/services/whatsappIngest";
import { KeyedSerial } from "./keyed-serial";
import {
  QueuesService,
  type InboundJob,
  type ReplyJob,
  type TranscriptJob,
} from "../../core/queue/queues.service";

const OVERDUE_REPLIES_LIMIT = 200;

/** What each job does. The rules are core's; this only connects them to the queues. */
@Injectable()
export class ProcessorsService {
  private readonly logger = new Logger("Jobs");
  /** Two messages from one person at once would race to create their conversation,
   *  and could be stored in the wrong order. */
  private readonly perContact = new KeyedSerial();
  /** A message that arrives while a reply is being written asks for one of its own.
   *  Written at the same time, both would answer it, possibly in the wrong order. */
  private readonly perConversation = new KeyedSerial();
  private stopping = false;

  constructor(private readonly queues: QueuesService) {}

  /** Has a running history import stop at its next page; it continues after restart. */
  stop() {
    this.stopping = true;
  }

  // ─── Queues ─────────────────────────────────────────────────────────────────

  inbound({ data, attemptsStarted }: Job<InboundJob>): Promise<void> {
    if (data.kind === "linked") return this.phoneLinked(data);
    const { phone, userId } = data.kind === "phone" ? data.record.envelope : data.envelope;
    return this.perContact.run(`${data.clinicId}|${phone ?? userId}`, () =>
      this.message(data, attemptsStarted > 1)
    );
  }

  private async message(job: Exclude<InboundJob, { kind: "linked" }>, retry: boolean) {
    const transport = await getWhatsappTransportById(job.clinicId, job.configId);
    if (!transport) {
      this.logger.warn(`dropped a message: number ${job.configId} is no longer connected`);
      return;
    }
    if (job.kind === "phone") {
      if (transport.provider !== "EVOLUTION") return;
      // JSON turned the date into a string.
      const sentAt = job.record.sentAt && new Date(job.record.sentAt);
      const record = { ...job.record, sentAt };
      await recordPhoneMessage(job.clinicId, job.configId, transport.instanceName, record);
      return;
    }
    const conversationId = await processInboundWhatsApp(job.envelope, transport, { retry });
    if (conversationId) await this.scheduleReply(conversationId);
  }

  private async phoneLinked({ clinicId, configId }: InboundJob) {
    const transport = await getWhatsappTransportById(clinicId, configId);
    if (transport?.provider !== "EVOLUTION") return;
    const { phone } = await getInstanceOwner(transport.instanceName);
    if (phone) await adoptLinkedPhone(clinicId, configId, phone);
  }

  reply({ data: { conversationId } }: Job<ReplyJob>): Promise<void> {
    return this.perConversation.run(conversationId, async () => {
      const claimed = await claimConversation(conversationId);
      if (!claimed) return;
      await processDebouncedConversation(claimed);
      // A retry, or a message that arrived while this reply was being written.
      await this.scheduleReply(conversationId);
    });
  }

  async transcript({ data, attemptsMade, opts }: Job<TranscriptJob>): Promise<void> {
    try {
      await transcribeStaffVoice(data.messageId);
    } catch (e) {
      if (attemptsMade + 1 >= (opts.attempts ?? 1)) await failStaffVoice(data.messageId);
      throw e;
    }
  }

  automation({ data }: Job<Automation>): Promise<string> {
    return sendAutomation(data);
  }

  async history({ data, attemptsMade, opts }: Job<HistorySyncRun>): Promise<void> {
    try {
      await runHistorySync(data, () => this.stopping);
    } catch (e) {
      if (attemptsMade + 1 >= (opts.attempts ?? 1)) {
        await failHistorySync(data, e instanceof Error ? e.message : String(e));
      }
      throw e;
    }
  }

  /** The message is safe in Postgres by now, and the replies sweep finds what is
   *  missed here, so this must not fail (and repeat) the job. */
  private async scheduleReply(conversationId: string) {
    try {
      const due = await nextReplyAt(conversationId);
      if (due) await this.queues.addReply(conversationId, due);
    } catch (e) {
      this.logger.warn(`reply left to the sweep: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ─── Sweeps ─────────────────────────────────────────────────────────────────

  async overdueReplies() {
    await this.queues.addOverdueReplies(await dueReplies(OVERDUE_REPLIES_LIMIT));
  }

  async pendingHistory() {
    await this.queues.addHistory(await runningHistorySyncs());
  }

  async staffAlerts() {
    await runStaffAlertSweep();
  }

  async dataReports() {
    await runDataReportSweep();
  }

  async appointments() {
    await this.queues.addAutomations(await runAppointmentSweep());
  }

  async housekeeping() {
    await this.queues.addTranscripts(await pendingStaffVoices());
    await purgeOldRecords();
  }
}
