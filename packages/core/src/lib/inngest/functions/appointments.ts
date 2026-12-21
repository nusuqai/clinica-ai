import "#server-only";
import { AppointmentStatus, OperationStatus, SenderType } from "@prisma/client";
import { expirePackages, settleSessionLines } from "../../../server/services/packages";
import { prisma } from "../../prisma";
import { inngest, type AppointmentNotifyData } from "../client";
import { sendTemplateMessage, WhatsAppApiError } from "../../meta/whatsapp";
import { EvolutionApiError } from "../../evolution/client";
import {
  resolveWhatsappTransport,
  sendWhatsAppText,
  type WhatsAppAddress,
  type WhatsAppTransport,
} from "../../whatsapp/transport";
import { effectiveEndUtc, effectiveStartUtc } from "../../appointment-timing";
import {
  buildTemplateVariables,
  buildTokenContext,
  buildFollowUpTokenContext,
  buildOperationTokenContext,
  fillCustomTemplate,
  isCustomTemplate,
  type AppointmentToken,
} from "../../appointment-templates";
import { fillTemplate } from "../../meta/template-render";
import { conversationRecipient, getWhatsappThread } from "../../../server/services/whatsappThread";

/**
 * Appointment automation engine.
 *
 * - `appointmentsSweep` is ONE platform-wide cron. Each tick DISCOVERS due
 *   appointments across all clinics with cheap indexed queries and hands each
 *   off as an `appointment/notify` event — it never calls WhatsApp itself, so
 *   the tick stays fast and can't hit a function timeout.
 * - `appointmentNotify` does the actual send, throttled per clinic so one busy
 *   clinic can't starve another or exceed its Meta messaging tier.
 *
 * Timing is data-driven: the schedule is a dumb heartbeat and each row's own
 * time decides whether it is due (converted to a true instant via the clinic
 * timezone — stored times are wall-clock; see lib/appointment-timing.ts).
 */

// Mark a no-show only once its end has passed by this margin (late arrivals).
const NO_SHOW_GRACE_MS = 30 * 60 * 1000;
// Stored times are wall-clock, so a coarse SQL pre-filter (which treats them as
// UTC) must be widened by more than any real timezone offset before the precise
// per-clinic refinement in JS. 18h comfortably covers every IANA offset.
const COARSE_BUFFER_MS = 18 * 60 * 60 * 1000;
// Widest reminder lead we pre-filter for; the exact per-clinic lead is applied
// in the refinement pass. 48h leaves headroom above the 24h default.
const MAX_LEAD_MS = 48 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Follow-up reminders key on a TreatmentRecord.followUpDate (a DATE, weeks out
// in the usual case). Pre-filter a wide window then refine per-binding lead in
// JS. We still fire for a short grace after the date if a tick was missed.
const MAX_FOLLOWUP_LEAD_MS = 60 * 24 * 60 * 60 * 1000; // 60 days
const FOLLOWUP_GRACE_MS = 2 * 24 * 60 * 60 * 1000; // 2 days

const OPEN_STATUSES = [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED];

// ─── Pass 1: no-show sweep ──────────────────────────────────────────────────

/** Marks PENDING/CONFIRMED appointments whose end has passed as NO_SHOW. */
async function sweepNoShows(now: Date): Promise<number> {
  const coarseBefore = new Date(now.getTime() + COARSE_BUFFER_MS);
  const cutoff = now.getTime() - NO_SHOW_GRACE_MS;

  const candidates = await prisma.appointment.findMany({
    where: {
      status: { in: OPEN_STATUSES },
      OR: [
        // Slot-based: has a slot whose (wall-clock) end is roughly past.
        { slotId: { not: null }, slot: { endTime: { lt: coarseBefore } } },
        // Order-based: booked on a day at/around today or earlier.
        { slotId: null, bookingDate: { lt: coarseBefore } },
      ],
    },
    select: {
      id: true,
      bookingDate: true,
      scheduledTime: true,
      totalDurationMin: true,
      slot: { select: { startTime: true, endTime: true } },
      rule: { select: { startTime: true, endTime: true } },
      clinic: { select: { timezone: true } },
    },
  });

  const dueIds = candidates
    .filter((a) => {
      const end = effectiveEndUtc(a, a.clinic.timezone);
      return end != null && end.getTime() < cutoff;
    })
    .map((a) => a.id);

  if (dueIds.length === 0) return 0;

  // One by one, so each no-show also settles its package sessions (a no-show
  // uses the reserved session; unit credit is untouched) in the same transaction.
  let count = 0;
  for (const id of dueIds) {
    await prisma.$transaction(async (tx) => {
      const res = await tx.appointment.updateMany({
        where: { id, status: { in: OPEN_STATUSES } },
        data: { status: AppointmentStatus.NO_SHOW },
      });
      if (res.count === 0) return;
      await settleSessionLines(tx, id, "NO_SHOW");
      count++;
    });
  }
  return count;
}

// ─── Pass 2: confirmation reminders ─────────────────────────────────────────

interface DueRow {
  id: string;
  clinicId: string;
}

/**
 * PENDING appointments within their clinic's reminder lead window that have not
 * been reminded yet. Gated on an enabled CONFIRM_REMINDER binding via a relation
 * filter, so clinics without a linked template are never selected.
 */
async function findDueReminders(now: Date): Promise<DueRow[]> {
  const coarseFrom = new Date(now.getTime() - COARSE_BUFFER_MS);
  const coarseTo = new Date(now.getTime() + MAX_LEAD_MS + COARSE_BUFFER_MS);

  const candidates = await prisma.appointment.findMany({
    where: {
      status: AppointmentStatus.PENDING,
      reminderSentAt: null,
      clinic: {
        appointmentTemplates: {
          some: { purpose: "CONFIRM_REMINDER", enabled: true },
        },
      },
      OR: [
        { slotId: { not: null }, slot: { startTime: { gte: coarseFrom, lte: coarseTo } } },
        // bookingDate is the day's midnight while the visit (rule start, or a
        // day-only time the team set) can be late that day: widen by a day.
        {
          slotId: null,
          bookingDate: { gte: new Date(coarseFrom.getTime() - DAY_MS), lte: coarseTo },
        },
      ],
    },
    select: {
      id: true,
      clinicId: true,
      bookingDate: true,
      scheduledTime: true,
      totalDurationMin: true,
      slot: { select: { startTime: true, endTime: true } },
      rule: { select: { startTime: true, endTime: true } },
      clinic: {
        select: {
          timezone: true,
          appointmentTemplates: {
            where: { purpose: "CONFIRM_REMINDER", enabled: true },
            select: { leadMinutes: true },
          },
        },
      },
    },
  });

  return candidates
    .filter((a) => {
      const binding = a.clinic.appointmentTemplates[0];
      if (!binding) return false;
      const start = effectiveStartUtc(a, a.clinic.timezone);
      if (!start) return false;
      const leadStart = start.getTime() - binding.leadMinutes * 60_000;
      return leadStart <= now.getTime() && now.getTime() < start.getTime();
    })
    .map((a) => ({ id: a.id, clinicId: a.clinicId }));
}

// ─── Pass 3: feedback requests ──────────────────────────────────────────────

/**
 * COMPLETED appointments whose completion is older than their clinic's feedback
 * delay and that have not been asked yet. `completedAt` is a true instant, so no
 * timezone conversion is needed here — only the per-clinic delay is applied.
 */
async function findDueFeedback(now: Date): Promise<DueRow[]> {
  const candidates = await prisma.appointment.findMany({
    where: {
      status: AppointmentStatus.COMPLETED,
      feedbackRequestedAt: null,
      completedAt: { not: null, lte: now },
      clinic: {
        appointmentTemplates: {
          some: { purpose: "FEEDBACK_REQUEST", enabled: true },
        },
      },
    },
    select: {
      id: true,
      clinicId: true,
      completedAt: true,
      clinic: {
        select: {
          appointmentTemplates: {
            where: { purpose: "FEEDBACK_REQUEST", enabled: true },
            select: { delayMinutes: true },
          },
        },
      },
    },
  });

  return candidates
    .filter((a) => {
      const binding = a.clinic.appointmentTemplates[0];
      if (!binding || !a.completedAt) return false;
      return a.completedAt.getTime() <= now.getTime() - binding.delayMinutes * 60_000;
    })
    .map((a) => ({ id: a.id, clinicId: a.clinicId }));
}

// ─── Pass 4: follow-up reminders ────────────────────────────────────────────

/**
 * Treatment records with a suggested follow-up date coming due (within the
 * clinic's FOLLOWUP_REMINDER lead) that have not been reminded yet. Gated on an
 * enabled binding via a relation filter, so a clinic without a linked template
 * is never selected. The `id` returned is the RECORD id (the follow-up's
 * subject), not an appointment id.
 */
async function findDueFollowUps(now: Date): Promise<DueRow[]> {
  const coarseFrom = new Date(now.getTime() - FOLLOWUP_GRACE_MS);
  const coarseTo = new Date(now.getTime() + MAX_FOLLOWUP_LEAD_MS);

  const candidates = await prisma.treatmentRecord.findMany({
    where: {
      followUpReminderSentAt: null,
      followUpDate: { not: null, gte: coarseFrom, lte: coarseTo },
      clinic: {
        appointmentTemplates: {
          some: { purpose: "FOLLOWUP_REMINDER", enabled: true },
        },
      },
    },
    select: {
      id: true,
      clinicId: true,
      followUpDate: true,
      clinic: {
        select: {
          appointmentTemplates: {
            where: { purpose: "FOLLOWUP_REMINDER", enabled: true },
            select: { leadMinutes: true },
          },
        },
      },
    },
  });

  return candidates
    .filter((r) => {
      const binding = r.clinic.appointmentTemplates[0];
      if (!binding || !r.followUpDate) return false;
      const target = r.followUpDate.getTime();
      const leadStart = target - binding.leadMinutes * 60_000;
      const dueEnd = target + FOLLOWUP_GRACE_MS;
      return leadStart <= now.getTime() && now.getTime() < dueEnd;
    })
    .map((r) => ({ id: r.id, clinicId: r.clinicId }));
}

// ─── Pass 5: operations ─────────────────────────────────────────────────────

/**
 * SCHEDULED operations within their clinic's OPERATION_REMINDER lead that have
 * not been reminded. The date + "HH:MM" are wall-clock, converted per clinic
 * timezone like day-only appointments.
 */
async function findDueOperationReminders(now: Date): Promise<DueRow[]> {
  const coarseFrom = new Date(now.getTime() - COARSE_BUFFER_MS - DAY_MS);
  const coarseTo = new Date(now.getTime() + MAX_LEAD_MS + COARSE_BUFFER_MS);
  const candidates = await prisma.operation.findMany({
    where: {
      status: OperationStatus.SCHEDULED,
      reminderSentAt: null,
      startTime: { not: null },
      scheduledDate: { gte: coarseFrom, lte: coarseTo },
      clinic: {
        appointmentTemplates: { some: { purpose: "OPERATION_REMINDER", enabled: true } },
      },
    },
    select: {
      id: true,
      clinicId: true,
      scheduledDate: true,
      startTime: true,
      clinic: {
        select: {
          timezone: true,
          appointmentTemplates: {
            where: { purpose: "OPERATION_REMINDER", enabled: true },
            select: { leadMinutes: true },
          },
        },
      },
    },
  });
  return candidates
    .filter((o) => {
      const binding = o.clinic.appointmentTemplates[0];
      if (!binding) return false;
      const start = effectiveStartUtc(
        { slot: null, bookingDate: o.scheduledDate, scheduledTime: o.startTime, rule: null },
        o.clinic.timezone
      );
      if (!start) return false;
      const leadStart = start.getTime() - binding.leadMinutes * 60_000;
      return leadStart <= now.getTime() && now.getTime() < start.getTime();
    })
    .map((o) => ({ id: o.id, clinicId: o.clinicId }));
}

/** DONE operations past their clinic's OPERATION_FOLLOWUP delay, not yet checked on. */
async function findDueOperationFollowUps(now: Date): Promise<DueRow[]> {
  const candidates = await prisma.operation.findMany({
    where: {
      status: OperationStatus.DONE,
      followUpSentAt: null,
      // Older than a week = the moment has passed; don't message out of the blue.
      doneAt: { not: null, gte: new Date(now.getTime() - 7 * DAY_MS), lte: now },
      clinic: {
        appointmentTemplates: { some: { purpose: "OPERATION_FOLLOWUP", enabled: true } },
      },
    },
    select: {
      id: true,
      clinicId: true,
      doneAt: true,
      clinic: {
        select: {
          appointmentTemplates: {
            where: { purpose: "OPERATION_FOLLOWUP", enabled: true },
            select: { delayMinutes: true },
          },
        },
      },
    },
  });
  return candidates
    .filter((o) => {
      const binding = o.clinic.appointmentTemplates[0];
      return (
        !!binding &&
        !!o.doneAt &&
        o.doneAt.getTime() + binding.delayMinutes * 60_000 <= now.getTime()
      );
    })
    .map((o) => ({ id: o.id, clinicId: o.clinicId }));
}

// ─── The cron ───────────────────────────────────────────────────────────────

export const appointmentsSweep = inngest.createFunction(
  {
    id: "appointments-sweep",
    // Hourly while pre-launch to conserve free-tier executions; tighten to
    // "*/15 * * * *" once there is real traffic on a paid tier.
    triggers: [{ cron: "0 * * * *" }],
  },
  async ({ step }) => {
    const now = new Date(await step.run("stamp-now", async () => new Date().toISOString()));

    const noShows = await step.run("sweep-no-shows", () => sweepNoShows(now));

    // Packages past their last valid day (idempotent; hourly is fine for a daily rule).
    await step.run("expire-packages", () => expirePackages(now));

    const reminders = await step.run("find-due-reminders", () => findDueReminders(now));
    if (reminders.length > 0) {
      await step.sendEvent(
        "queue-reminders",
        reminders.map((r) => ({
          name: "appointment/notify" as const,
          data: { appointmentId: r.id, clinicId: r.clinicId, purpose: "CONFIRM_REMINDER" as const },
          // Dedupe repeat emits within a sweep-retry; the DB flag guards ticks.
          id: `remind-${r.id}`,
        }))
      );
    }

    const feedback = await step.run("find-due-feedback", () => findDueFeedback(now));
    if (feedback.length > 0) {
      await step.sendEvent(
        "queue-feedback",
        feedback.map((r) => ({
          name: "appointment/notify" as const,
          data: { appointmentId: r.id, clinicId: r.clinicId, purpose: "FEEDBACK_REQUEST" as const },
          id: `feedback-${r.id}`,
        }))
      );
    }

    const followUps = await step.run("find-due-followups", () => findDueFollowUps(now));
    if (followUps.length > 0) {
      await step.sendEvent(
        "queue-followups",
        followUps.map((r) => ({
          name: "appointment/notify" as const,
          // Follow-ups carry the RECORD id, not an appointment id.
          data: { recordId: r.id, clinicId: r.clinicId, purpose: "FOLLOWUP_REMINDER" as const },
          id: `followup-${r.id}`,
        }))
      );
    }

    const opReminders = await step.run("find-due-operation-reminders", () =>
      findDueOperationReminders(now)
    );
    const opFollowUps = await step.run("find-due-operation-followups", () =>
      findDueOperationFollowUps(now)
    );
    const opEvents = [
      ...opReminders.map((r) => ({
        name: "appointment/notify" as const,
        data: {
          operationId: r.id,
          clinicId: r.clinicId,
          purpose: "OPERATION_REMINDER" as const,
        },
        id: `op-remind-${r.id}`,
      })),
      ...opFollowUps.map((r) => ({
        name: "appointment/notify" as const,
        data: {
          operationId: r.id,
          clinicId: r.clinicId,
          purpose: "OPERATION_FOLLOWUP" as const,
        },
        id: `op-followup-${r.id}`,
      })),
    ];
    if (opEvents.length > 0) await step.sendEvent("queue-operations", opEvents);

    return {
      noShows,
      reminders: reminders.length,
      feedback: feedback.length,
      followUps: followUps.length,
      operationReminders: opReminders.length,
      operationFollowUps: opFollowUps.length,
    };
  }
);

// ─── The throttled sender ───────────────────────────────────────────────────

// Fallback labels for the inbox thread when a binding has no snapshotted text
// (legacy rows saved before bodyText was captured).
const PURPOSE_LABEL = {
  CONFIRM_REMINDER: "تذكير بالموعد — برجاء تأكيد الحجز",
  FEEDBACK_REQUEST: "طلب تقييم بعد الزيارة",
  FOLLOWUP_REMINDER: "تذكير بموعد المتابعة — حان وقت الحجز",
  OPERATION_REMINDER: "تذكير بموعد العملية",
  OPERATION_FOLLOWUP: "اطمئنان بعد العملية",
} as const;

/**
 * Renders the exact message text from the binding's snapshotted template
 * (header / body / footer), filling the body's {{n}} placeholders with the
 * resolved variables — so the admin inbox shows what the patient received,
 * with no Graph API call. Header/footer are static (Meta keeps them variable-
 * free in our create flow), so only the body is filled.
 */
function renderBindingText(
  binding: { bodyText: string; headerText: string; footerText: string },
  variables: string[],
  fallback: string
): string {
  if (!binding.bodyText.trim()) return fallback;
  const parts = [
    binding.headerText.trim(),
    fillTemplate(binding.bodyText, variables).trim(),
    binding.footerText.trim(),
  ].filter(Boolean);
  return parts.join("\n\n");
}

type AutomationBinding = {
  templateName: string;
  languageCode: string;
  bodyText: string;
  headerText: string;
  footerText: string;
};

/**
 * The text the patient receives (Evolution) / sees in the inbox thread (both):
 * a clinic-written custom text has its {{token}} names filled from `context`;
 * a Meta template is rendered from its snapshot with the ordered variables.
 */
function renderAutomationText(
  binding: AutomationBinding,
  variables: string[],
  context: Record<AppointmentToken, string>,
  fallback: string
): string {
  if (isCustomTemplate(binding.templateName)) {
    return fillCustomTemplate(binding.bodyText, (t) => context[t]).trim() || fallback;
  }
  return renderBindingText(binding, variables, fallback);
}

/**
 * True when a binding can't be delivered over this clinic's connection at all:
 * a clinic-written text has no approved Meta template behind it, so the
 * official API (which refuses free text outside the 24h window) can't send it.
 */
/**
 * The number an automated message goes out from: a number of the visit's
 * branch (the one the patient last used there, else any of that branch's),
 * else the number the patient last used, else the clinic's main number — always
 * among the numbers that can deliver this binding (custom text → WhatsApp Web;
 * an approved template → the official number).
 */
function automationTransport(
  clinicId: string,
  conversationId: string | null,
  binding: AutomationBinding,
  branchId: string | null
): Promise<WhatsAppTransport | null> {
  return resolveWhatsappTransport(clinicId, conversationId, {
    only: isCustomTemplate(binding.templateName) ? "EVOLUTION" : "META_CLOUD",
    preferBranchId: branchId,
  });
}

function bindingUnsendable(transport: WhatsAppTransport, binding: AutomationBinding): boolean {
  return transport.provider === "META_CLOUD" && isCustomTemplate(binding.templateName);
}

/**
 * Sends one automation message over the clinic's connection: an approved
 * template on the official API, plain text on Evolution (no templates, no 24h
 * window — a leftover Meta binding is sent as its rendered text). Returns the
 * provider message id.
 */
async function sendAutomationMessage(
  transport: WhatsAppTransport,
  recipient: WhatsAppAddress,
  binding: AutomationBinding,
  variables: string[],
  text: string
): Promise<string | null> {
  if (transport.provider === "EVOLUTION") {
    return sendWhatsAppText(transport, recipient, text);
  }
  return sendTemplateMessage(
    recipient,
    { name: binding.templateName, languageCode: binding.languageCode, variables },
    transport
  );
}

/**
 * A rejection that will never succeed on retry (unknown template, number not on
 * WhatsApp) — mark handled instead of re-queuing. Network errors, rate limits
 * and a disconnected Evolution instance stay retryable.
 */
function isPermanentSendError(err: unknown): err is Error {
  if (err instanceof WhatsAppApiError) return !err.isOutsideServiceWindow;
  if (err instanceof EvolutionApiError) return err.status === 400;
  return false;
}

export const appointmentNotify = inngest.createFunction(
  {
    id: "appointment-notify",
    triggers: [{ event: "appointment/notify" }],
    // Per-clinic isolation: one clinic's backlog can't starve another, and each
    // stays within its own WhatsApp throughput.
    concurrency: { key: "event.data.clinicId", limit: 5 },
    throttle: { key: "event.data.clinicId", limit: 20, period: "60s" },
    retries: 4,
  },
  async ({ event, step }) => {
    const data = event.data as AppointmentNotifyData;
    const { clinicId, purpose } = data;

    const result = await step.run("send", async () => {
      if (purpose === "FOLLOWUP_REMINDER") {
        return sendFollowUpReminder(data.recordId!, clinicId);
      }
      if (purpose === "OPERATION_REMINDER" || purpose === "OPERATION_FOLLOWUP") {
        return sendOperationNotify(data.operationId!, clinicId, purpose);
      }
      return sendAppointmentNotify(data.appointmentId!, clinicId, purpose);
    });

    return { ...data, result };
  }
);

/**
 * Sends one appointment-scoped automation (confirm reminder or feedback request)
 * and returns a short outcome tag. Re-checks state at send time, gates on an
 * enabled binding, and threads the outbound into the patient's inbox.
 */
async function sendAppointmentNotify(
  appointmentId: string,
  clinicId: string,
  purpose: "CONFIRM_REMINDER" | "FEEDBACK_REQUEST"
): Promise<string> {
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    select: {
      id: true,
      branchId: true,
      status: true,
      orderNumber: true,
      bookingDate: true,
      scheduledTime: true,
      rule: { select: { mode: true } },
      reminderSentAt: true,
      feedbackRequestedAt: true,
      patient: { select: { id: true, fullName: true, phone: true } },
      doctor: {
        select: {
          fullName: true,
          title: true,
          specialty: { select: { name: true } },
        },
      },
      branch: { select: { name: true, address: true } },
      slot: { select: { startTime: true, date: true } },
      clinic: { select: { id: true, name: true } },
    },
  });
  if (!appt) return "gone";

  // Re-check state at send time — it may have changed since discovery.
  if (purpose === "CONFIRM_REMINDER") {
    if (appt.status !== AppointmentStatus.PENDING || appt.reminderSentAt) return "stale";
  } else {
    if (appt.status !== AppointmentStatus.COMPLETED || appt.feedbackRequestedAt) return "stale";
  }

  // The binding is the gate: no enabled binding → don't send, and DON'T set
  // the dedupe flag, so it fires later if the clinic links a template.
  const binding = await prisma.clinicAppointmentTemplate.findUnique({
    where: { clinicId_purpose: { clinicId, purpose } },
  });
  if (!binding || !binding.enabled) return "no_binding";

  const thread = await getWhatsappThread(clinicId, appt.patient);
  const transport = await automationTransport(clinicId, thread?.id ?? null, binding, appt.branchId);
  if (!transport) return "no_creds";
  if (bindingUnsendable(transport, binding)) return "no_binding";

  const recipient = thread ? conversationRecipient(thread) : null;
  if (!recipient) return "no_recipient";

  const context = buildTokenContext(appt);
  const variables = buildTemplateVariables(binding.variableMap, context);
  const text = renderAutomationText(binding, variables, context, PURPOSE_LABEL[purpose]);

  // Kept so a patient who quotes (or taps a button on) this template links back to it.
  let wamid: string | null = null;
  try {
    wamid = await sendAutomationMessage(transport, recipient, binding, variables, text);
  } catch (err) {
    // A permanent rejection (unknown template, bad number) will never
    // succeed on retry — mark it handled so we stop re-queuing it, and log.
    if (isPermanentSendError(err)) {
      await markHandled(appointmentId, purpose);
      console.error(`appointment/notify permanent failure (${appointmentId}):`, err.message);
      return "send_failed_permanent";
    }
    throw err; // transient → let Inngest retry with backoff
  }

  await markHandled(appointmentId, purpose);

  // Thread the outbound so the patient's reply has context (best-effort).
  if (thread) {
    await prisma.message.create({
      data: {
        clinicId,
        conversationId: thread.id,
        whatsappMessageId: wamid,
        whatsappConfigId: transport.configId,
        senderType: SenderType.AGENT,
        content: text,
        metadata: {
          automation: purpose,
          appointmentId,
          template: binding.templateName,
          language: binding.languageCode,
          variables,
        },
        isRead: true,
      },
    });
    await prisma.conversation.update({
      where: { id: thread.id },
      data: { updatedAt: new Date() },
    });
  }

  return "sent";
}

/**
 * Sends the follow-up reminder for one treatment record: the "time to book your
 * follow-up" template, drawn from the record's own patient/doctor/clinic. This
 * fires days before the visit's followUpDate — well outside WhatsApp's 24h
 * service window — so it MUST be an approved template (free-form is refused
 * there). When the patient replies, the normal agent takes over inside the
 * window and books the visit.
 *
 * Skips (and marks handled) if the patient already has an upcoming booking with
 * that doctor — there is nothing to nudge.
 */
async function sendFollowUpReminder(recordId: string, clinicId: string): Promise<string> {
  const record = await prisma.treatmentRecord.findUnique({
    where: { id: recordId },
    select: {
      id: true,
      branchId: true,
      followUpDate: true,
      followUpReminderSentAt: true,
      patient: { select: { id: true, fullName: true, phone: true } },
      doctor: {
        select: {
          id: true,
          fullName: true,
          title: true,
          specialty: { select: { name: true } },
        },
      },
      branch: { select: { name: true, address: true } },
      clinic: { select: { id: true, name: true } },
    },
  });
  if (!record) return "gone";

  // Re-check at send time: still unsent, and the follow-up date wasn't cleared.
  if (record.followUpReminderSentAt || !record.followUpDate) return "stale";

  // Already re-booked with this doctor? Nothing to remind — mark handled so we
  // stop, without sending.
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const alreadyBooked = await prisma.appointment.findFirst({
    where: {
      clinicId,
      patientId: record.patient.id,
      doctorId: record.doctor.id,
      status: { in: OPEN_STATUSES },
      OR: [{ slot: { startTime: { gt: new Date() } } }, { bookingDate: { gte: today } }],
    },
    select: { id: true },
  });
  if (alreadyBooked) {
    await markFollowUpHandled(recordId);
    return "already_booked";
  }

  const binding = await prisma.clinicAppointmentTemplate.findUnique({
    where: { clinicId_purpose: { clinicId, purpose: "FOLLOWUP_REMINDER" } },
  });
  if (!binding || !binding.enabled) return "no_binding";

  const thread = await getWhatsappThread(clinicId, record.patient);
  const transport = await automationTransport(
    clinicId,
    thread?.id ?? null,
    binding,
    record.branchId
  );
  if (!transport) return "no_creds";
  if (bindingUnsendable(transport, binding)) return "no_binding";

  const recipient = thread ? conversationRecipient(thread) : null;
  if (!recipient) return "no_recipient";

  const context = buildFollowUpTokenContext(record);
  const variables = buildTemplateVariables(binding.variableMap, context);
  const text = renderAutomationText(binding, variables, context, PURPOSE_LABEL.FOLLOWUP_REMINDER);

  // Kept so a patient who quotes (or taps a button on) this template links back to it.
  let wamid: string | null = null;
  try {
    wamid = await sendAutomationMessage(transport, recipient, binding, variables, text);
  } catch (err) {
    if (isPermanentSendError(err)) {
      await markFollowUpHandled(recordId);
      console.error(`follow-up reminder permanent failure (${recordId}):`, err.message);
      return "send_failed_permanent";
    }
    throw err; // transient → let Inngest retry with backoff
  }

  await markFollowUpHandled(recordId);

  if (thread) {
    await prisma.message.create({
      data: {
        clinicId,
        conversationId: thread.id,
        whatsappMessageId: wamid,
        whatsappConfigId: transport.configId,
        senderType: SenderType.AGENT,
        content: text,
        metadata: {
          automation: "FOLLOWUP_REMINDER",
          recordId,
          template: binding.templateName,
          language: binding.languageCode,
          variables,
        },
        isRead: true,
      },
    });
    await prisma.conversation.update({
      where: { id: thread.id },
      data: { updatedAt: new Date() },
    });
  }

  return "sent";
}

/** Stamps the purpose-specific dedupe flag so the message is never re-sent. */
async function markHandled(
  appointmentId: string,
  purpose: "CONFIRM_REMINDER" | "FEEDBACK_REQUEST"
): Promise<void> {
  await prisma.appointment.update({
    where: { id: appointmentId },
    data:
      purpose === "CONFIRM_REMINDER"
        ? { reminderSentAt: new Date() }
        : { feedbackRequestedAt: new Date() },
  });
}

/** Stamps a record's follow-up dedupe flag so the reminder is never re-sent. */
async function markFollowUpHandled(recordId: string): Promise<void> {
  await prisma.treatmentRecord.update({
    where: { id: recordId },
    data: { followUpReminderSentAt: new Date() },
  });
}

/**
 * Sends an operation automation: the reminder before a SCHEDULED operation, or
 * the post-op check-in after it was marked DONE. Same gates as the appointment
 * automations (enabled binding, deliverable over this number), re-checked at
 * send time, and threaded into the patient's inbox.
 */
async function sendOperationNotify(
  operationId: string,
  clinicId: string,
  purpose: "OPERATION_REMINDER" | "OPERATION_FOLLOWUP"
): Promise<string> {
  const op = await prisma.operation.findUnique({
    where: { id: operationId },
    select: {
      id: true,
      name: true,
      status: true,
      branchId: true,
      hospitalName: true,
      scheduledDate: true,
      startTime: true,
      reminderSentAt: true,
      followUpSentAt: true,
      patient: { select: { id: true, fullName: true, phone: true } },
      doctor: {
        select: { fullName: true, title: true, specialty: { select: { name: true } } },
      },
      branch: { select: { name: true, address: true } },
      clinic: { select: { name: true } },
    },
  });
  if (!op) return "gone";
  if (purpose === "OPERATION_REMINDER") {
    if (op.status !== OperationStatus.SCHEDULED || op.reminderSentAt) return "stale";
  } else if (op.status !== OperationStatus.DONE || op.followUpSentAt) {
    return "stale";
  }

  const binding = await prisma.clinicAppointmentTemplate.findUnique({
    where: { clinicId_purpose: { clinicId, purpose } },
  });
  if (!binding || !binding.enabled) return "no_binding";

  const thread = await getWhatsappThread(clinicId, op.patient);
  const transport = await automationTransport(clinicId, thread?.id ?? null, binding, op.branchId);
  if (!transport) return "no_creds";
  if (bindingUnsendable(transport, binding)) return "no_binding";
  const recipient = thread ? conversationRecipient(thread) : null;
  if (!recipient) return "no_recipient";

  const context = buildOperationTokenContext(op);
  const variables = buildTemplateVariables(binding.variableMap, context);
  const text = renderAutomationText(binding, variables, context, PURPOSE_LABEL[purpose]);

  const markHandled = () =>
    prisma.operation.update({
      where: { id: operationId },
      data:
        purpose === "OPERATION_REMINDER"
          ? { reminderSentAt: new Date() }
          : { followUpSentAt: new Date() },
    });

  let wamid: string | null = null;
  try {
    wamid = await sendAutomationMessage(transport, recipient, binding, variables, text);
  } catch (err) {
    if (isPermanentSendError(err)) {
      await markHandled();
      console.error(`operation notify permanent failure (${operationId}):`, err.message);
      return "send_failed_permanent";
    }
    throw err;
  }
  await markHandled();

  if (thread) {
    await prisma.message.create({
      data: {
        clinicId,
        conversationId: thread.id,
        whatsappMessageId: wamid,
        whatsappConfigId: transport.configId,
        senderType: SenderType.AGENT,
        content: text,
        metadata: {
          automation: purpose,
          operationId,
          template: binding.templateName,
          language: binding.languageCode,
          variables,
        },
        isRead: true,
      },
    });
    await prisma.conversation.update({
      where: { id: thread.id },
      data: { updatedAt: new Date() },
    });
  }
  return "sent";
}
