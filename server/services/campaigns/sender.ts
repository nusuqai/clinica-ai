import "server-only";
import {
  CampaignNumberStatus as NS,
  CampaignPauseReason,
  CampaignRecipientStatus as RS,
  CampaignSkipReason,
  CampaignStatus as CS,
  MarketingOptOutSource,
  MessageDelivery,
  Prisma,
  SenderType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  MARKETING_LIMIT_RETRY_HOURS,
  MAX_CONSECUTIVE_FAILURES,
  RETRY_DELAYS_MIN,
  composeCampaignText,
  addressRecipient,
} from "@/lib/campaigns/shared";
import { sendingWindow } from "@/lib/campaigns/time";
import { WHATSAPP_WINDOW_MS } from "@/lib/meta/window";
import { WhatsAppApiError, sendTemplateMessage } from "@/lib/meta/whatsapp";
import * as evolution from "@/lib/evolution/client";
import { EvolutionApiError } from "@/lib/evolution/client";
import { evolutionWebhookUrl } from "@/lib/evolution/config";
import {
  getWhatsappTransportById,
  sendWhatsAppMedia,
  sendWhatsAppText,
  type WhatsAppTransport,
} from "@/lib/whatsapp/transport";
import { downloadPatientMedia } from "@/lib/supabase/storage";
import { resolveActiveSession } from "@/server/services/agentSession";
import { resolveConversation } from "@/server/services/whatsappIngest";
import {
  chargeCampaignMessage,
  getClinicUnitPrices,
  notifyUnitAlert,
} from "@/server/services/aiCredit";
import { addOptOut, optedOutAddresses } from "./optOut";
import { finishNumberIfEmpty, pauseNumber, startCampaign } from "./lifecycle";

/**
 * The campaign sender (docs/bulk-messages.md §7.3). pg_cron calls
 * /api/cron/campaigns every few seconds; each tick:
 *   1. starts scheduled campaigns whose time has come;
 *   2. claims every number whose next send is due (FOR UPDATE SKIP LOCKED, so
 *      overlapping ticks never take the same number);
 *   3. sends ONE message from each, then sets its next send to now + a random
 *      gap (or the next sending window / day, at the hours or the daily cap).
 */

const CLAIM_LIMIT = 25;
/** A claimed number is held this long, so a crashed tick frees it again. */
const CLAIM_HOLD_SEC = 120;

export async function runCampaignTick(): Promise<{ started: number; sent: number }> {
  const started = await startDueCampaigns();
  const claimed = await claimDueNumbers();
  let sent = 0;
  // Numbers send in parallel (each is its own WhatsApp account); a tick sends
  // at most one message per number.
  const results = await Promise.allSettled(
    claimed.map((n) => sendNext(n.campaignId, n.whatsappConfigId))
  );
  for (const r of results) {
    if (r.status === "fulfilled" && r.value) sent++;
    if (r.status === "rejected") console.error("[campaigns] send failed:", r.reason);
  }
  return { started, sent };
}

async function startDueCampaigns(): Promise<number> {
  const due = await prisma.campaign.findMany({
    where: { status: CS.SCHEDULED, scheduledAt: { lte: new Date() } },
    select: { id: true },
    take: 20,
  });
  for (const c of due) await startCampaign(c.id);
  return due.length;
}

async function claimDueNumbers(): Promise<{ campaignId: string; whatsappConfigId: string }[]> {
  return prisma.$queryRaw<{ campaignId: string; whatsappConfigId: string }[]>`
    UPDATE "campaign_numbers" n
       SET "nextSendAt" = now() + make_interval(secs => ${CLAIM_HOLD_SEC}::double precision)
      FROM (
        SELECT cn."campaignId", cn."whatsappConfigId"
          FROM "campaign_numbers" cn
          JOIN "campaigns" c ON c."id" = cn."campaignId"
         WHERE cn."status" = 'SENDING'
           AND c."status" = 'RUNNING'
           AND cn."nextSendAt" <= now()
         ORDER BY cn."nextSendAt"
         LIMIT ${CLAIM_LIMIT}
         FOR UPDATE OF cn SKIP LOCKED
      ) due
     WHERE n."campaignId" = due."campaignId"
       AND n."whatsappConfigId" = due."whatsappConfigId"
    RETURNING n."campaignId"::text AS "campaignId", n."whatsappConfigId"::text AS "whatsappConfigId"`;
}

type CampaignRow = Prisma.CampaignGetPayload<{
  include: { clinic: { select: { timezone: true } } };
}>;

function randomGapSec(c: { gapMinSec: number; gapMaxSec: number }): number {
  const min = Math.max(1, c.gapMinSec);
  const max = Math.max(min, c.gapMaxSec);
  return min + Math.random() * (max - min);
}

async function setNext(
  campaignId: string,
  configId: string,
  at: Date,
  extra: Prisma.CampaignNumberUpdateInput = {}
) {
  await prisma.campaignNumber.update({
    where: { campaignId_whatsappConfigId: { campaignId, whatsappConfigId: configId } },
    data: { nextSendAt: at, ...extra },
  });
}

/** Sends the next recipient of one number. True when a message went out. */
async function sendNext(campaignId: string, configId: string): Promise<boolean> {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { clinic: { select: { timezone: true } } },
  });
  if (!campaign || campaign.status !== CS.RUNNING) return false;
  const now = new Date();

  // Sending hours (clinic wall clock) and the daily cap per number.
  const win = sendingWindow(now, campaign.clinic.timezone, campaign);
  if (!win.open) {
    await setNext(campaignId, configId, win.nextWindowStart);
    return false;
  }
  const sentToday = await prisma.campaignRecipient.count({
    where: { campaignId, whatsappConfigId: configId, sentAt: { gte: win.windowStart } },
  });
  if (sentToday >= campaign.dailyCap) {
    await setNext(campaignId, configId, win.nextWindowStart);
    return false;
  }

  // The next recipient whose turn (or retry time) has come.
  const recipient = await prisma.campaignRecipient.findFirst({
    where: {
      campaignId,
      whatsappConfigId: configId,
      status: RS.PENDING,
      OR: [{ retryAt: null }, { retryAt: { lte: now } }],
    },
    orderBy: [{ attempts: "asc" }, { createdAt: "asc" }],
  });
  if (!recipient) {
    const later = await prisma.campaignRecipient.findFirst({
      where: { campaignId, whatsappConfigId: configId, status: RS.PENDING, retryAt: { gt: now } },
      orderBy: { retryAt: "asc" },
      select: { retryAt: true },
    });
    if (later?.retryAt) await setNext(campaignId, configId, later.retryAt);
    else await finishNumberIfEmpty(campaignId, configId);
    return false;
  }

  // Someone may have opted out after the campaign was created.
  if (!campaign.includeOptedOut) {
    const out = await optedOutAddresses(campaign.clinicId, [recipient.address]);
    if (out.has(recipient.address)) {
      await prisma.campaignRecipient.update({
        where: { id: recipient.id },
        data: { status: RS.SKIPPED, skipReason: CampaignSkipReason.OPTED_OUT },
      });
      await setNext(campaignId, configId, new Date());
      return false;
    }
  }

  // Units: stop the whole campaign before going negative.
  const prices = await getClinicUnitPrices(campaign.clinicId);
  const credit = await prisma.clinicAiCredit.findUnique({
    where: { clinicId: campaign.clinicId },
    select: { unitBalance: true },
  });
  if (!credit || credit.unitBalance.lt(prices.campaign)) {
    await pauseNumber(campaignId, configId, CampaignPauseReason.UNITS_OUT);
    return false;
  }

  const transport = await getWhatsappTransportById(campaign.clinicId, configId);
  if (!transport) {
    await pauseNumber(campaignId, configId, CampaignPauseReason.DISCONNECTED);
    return false;
  }
  if (transport.provider === "EVOLUTION") {
    const ok = await prepareEvolution(transport.instanceName, configId);
    if (!ok) {
      await pauseNumber(campaignId, configId, CampaignPauseReason.DISCONNECTED);
      return false;
    }
  }

  const outcome = await deliver(campaign, recipient, transport);
  await afterSend(campaign, configId, recipient, outcome);
  return outcome.kind === "sent";
}

// ─── Evolution prep ──────────────────────────────────────────────────────────

/** Instances already subscribed to delivery updates in this server process. */
const webhookSet = new Set<string>();

async function prepareEvolution(instanceName: string, configId: string): Promise<boolean> {
  let state: evolution.ConnectionState;
  try {
    state = await evolution.getConnectionState(instanceName);
  } catch {
    return false;
  }
  if (state !== "open") return false;
  if (!webhookSet.has(instanceName)) {
    // Older instances were created before MESSAGES_UPDATE was subscribed — the
    // delivered/read ticks need it.
    const cfg = await prisma.whatsappConfig.findUnique({
      where: { id: configId },
      select: { webhookToken: true },
    });
    if (cfg) {
      await evolution
        .setInstanceWebhook(instanceName, evolutionWebhookUrl(cfg.webhookToken))
        .then(() => webhookSet.add(instanceName))
        .catch((err) => console.error("[campaigns] setInstanceWebhook failed:", err));
    }
  }
  return true;
}

// ─── One send ────────────────────────────────────────────────────────────────

type Outcome =
  | { kind: "sent" }
  | { kind: "retry"; at: Date; code: string; message: string; countsAsFailure: boolean }
  | { kind: "failed"; code: string; message: string }
  | { kind: "skipped"; reason: CampaignSkipReason; code: string; message: string }
  | { kind: "pause"; reason: CampaignPauseReason; code: string; message: string };

type RecipientRow = Prisma.CampaignRecipientGetPayload<object>;

const mediaCache = new Map<string, Buffer>();

async function campaignMedia(path: string): Promise<Buffer | null> {
  const hit = mediaCache.get(path);
  if (hit) return hit;
  const bytes = await downloadPatientMedia(path);
  if (bytes) {
    if (mediaCache.size > 20) mediaCache.clear();
    mediaCache.set(path, bytes);
  }
  return bytes;
}

/** Fills a template body's {{1}}, {{2}}… with the campaign's fixed values. */
function renderTemplate(body: string, values: string[]): string {
  return body.replace(/\{\{\s*(\d+)\s*\}\}/g, (_m, n: string) => values[Number(n) - 1] ?? "");
}

async function deliver(
  campaign: CampaignRow,
  recipient: RecipientRow,
  transport: WhatsAppTransport
): Promise<Outcome> {
  // The thread this message lives in — pasted numbers get one now, so a reply
  // lands next to it and the AI answers with it in context.
  const conversationId =
    recipient.conversationId ??
    (
      await resolveConversation(
        campaign.clinicId,
        { ...addressRecipient(recipient.address), name: recipient.name ?? "" },
        transport.provider === "EVOLUTION"
          ? {
              savedNameFor: (p) => evolution.findSavedContactName(transport.instanceName, p),
            }
          : {}
      )
    ).id;

  // Official: free-form inside the 24h window (cheaper), the template outside.
  let useTemplate = false;
  if (transport.provider === "META_CLOUD") {
    const lastIn = await prisma.message.findFirst({
      where: {
        conversationId,
        senderType: SenderType.USER,
        whatsappConfigId: transport.configId,
        createdAt: { gt: new Date(Date.now() - WHATSAPP_WINDOW_MS) },
      },
      select: { id: true },
    });
    useTemplate = !lastIn;
    if (useTemplate && !campaign.templateName) {
      return { kind: "failed", code: "NO_TEMPLATE", message: "خارج نافذة 24 ساعة ولا يوجد قالب" };
    }
  }

  const textIndex =
    recipient.textIndex ??
    (campaign.texts.length > 0 ? Math.floor(Math.random() * campaign.texts.length) : 0);
  const text = composeCampaignText(campaign.texts[textIndex] ?? "", campaign.appendOptOutLine);
  const content = useTemplate
    ? renderTemplate(campaign.templateBody ?? campaign.templateName ?? "", campaign.templateValues)
    : text;
  const withMedia = !useTemplate && !!campaign.mediaPath;

  // Write the row BEFORE sending: our own Evolution echo then matches it
  // (claimOwnEcho) instead of being taken for a manual reply that switches the
  // AI off; and a retry reuses this same row.
  const metadata = {
    source: "campaign",
    campaign: { campaignId: campaign.id, recipientId: recipient.id },
    ...(useTemplate
      ? { template: { name: campaign.templateName, language: campaign.templateLanguage } }
      : {}),
    ...(withMedia
      ? {
          media: {
            kind: campaign.mediaKind ?? "document",
            storagePath: campaign.mediaPath,
            mimeType: campaign.mediaMime ?? "application/octet-stream",
            filename: campaign.mediaName ?? undefined,
            caption: text,
          },
        }
      : {}),
  } as unknown as Prisma.InputJsonValue;

  let messageId = recipient.messageId;
  if (messageId) {
    // A retry: if the first attempt actually went through (we saw its echo or
    // got its id), don't send twice.
    const prev = await prisma.message.findUnique({
      where: { id: messageId },
      select: { whatsappMessageId: true },
    });
    if (prev?.whatsappMessageId) return { kind: "sent" };
    await prisma.message.update({
      where: { id: messageId },
      data: {
        content: withMedia ? text : content,
        metadata,
        deliveryStatus: MessageDelivery.QUEUED,
        sendAttempts: { increment: 1 },
      },
    });
  } else {
    const sessionId = await resolveActiveSession(conversationId, campaign.clinicId);
    const m = await prisma.message.create({
      data: {
        conversationId,
        sessionId,
        clinicId: campaign.clinicId,
        senderType: SenderType.ADMIN,
        senderId: campaign.createdById,
        content: withMedia ? text : content,
        metadata,
        isRead: true,
        whatsappConfigId: transport.configId,
        deliveryStatus: MessageDelivery.QUEUED,
        sendAttempts: 1,
      },
    });
    messageId = m.id;
  }
  await prisma.campaignRecipient.update({
    where: { id: recipient.id },
    data: {
      messageId,
      conversationId,
      textIndex,
      usedTemplate: useTemplate,
      attempts: { increment: 1 },
    },
  });

  const to = addressRecipient(recipient.address);
  let wamid: string | null;
  try {
    if (useTemplate && transport.provider === "META_CLOUD") {
      wamid = await sendTemplateMessage(
        to,
        {
          name: campaign.templateName!,
          languageCode: campaign.templateLanguage ?? "ar",
          variables: campaign.templateValues,
        },
        transport
      );
    } else if (withMedia) {
      const bytes = await campaignMedia(campaign.mediaPath!);
      if (!bytes) throw new Error("campaign attachment missing from storage");
      wamid = await sendWhatsAppMedia(transport, to, {
        kind: (campaign.mediaKind as "image" | "video" | "document") ?? "document",
        bytes,
        mimeType: campaign.mediaMime ?? "application/octet-stream",
        filename: campaign.mediaName ?? undefined,
        caption: text,
      });
    } else {
      wamid = await sendWhatsAppText(transport, to, text);
    }
  } catch (err) {
    await prisma.message.update({
      where: { id: messageId },
      data: { deliveryStatus: MessageDelivery.FAILED },
    });
    return classify(err, recipient.attempts + 1);
  }

  await prisma.message.update({
    where: { id: messageId },
    data: {
      deliveryStatus: MessageDelivery.SENT,
      ...(wamid ? { whatsappMessageId: wamid } : {}),
    },
  });
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });
  return { kind: "sent" };
}

/** Maps a send error to what happens next (docs/bulk-messages.md §7.3 retries). */
function classify(err: unknown, attempts: number): Outcome {
  const message = err instanceof Error ? err.message.slice(0, 500) : String(err);
  const temporary = (code: string): Outcome => {
    const delay = RETRY_DELAYS_MIN[attempts - 1];
    if (delay === undefined) return { kind: "failed", code, message };
    return {
      kind: "retry",
      at: new Date(Date.now() + delay * 60_000),
      code,
      message,
      countsAsFailure: true,
    };
  };

  if (err instanceof WhatsAppApiError) {
    const code = String(err.code ?? err.status);
    switch (err.code) {
      case 131026:
        return { kind: "skipped", reason: CampaignSkipReason.NOT_ON_WHATSAPP, code, message };
      case 131050:
        return { kind: "skipped", reason: CampaignSkipReason.OPTED_OUT, code, message };
      case 131049:
        return attempts > 1
          ? { kind: "failed", code, message }
          : {
              kind: "retry",
              at: new Date(Date.now() + MARKETING_LIMIT_RETRY_HOURS * 3600_000),
              code,
              message,
              countsAsFailure: false,
            };
      case 131047:
        // The window closed between the check and the send: the retry picks the template.
        return { kind: "retry", at: new Date(), code, message, countsAsFailure: false };
      case 132000:
      case 132001:
      case 132015:
      case 132016:
        return { kind: "pause", reason: CampaignPauseReason.TEMPLATE_PAUSED, code, message };
      case 190:
      case 131031:
        return { kind: "pause", reason: CampaignPauseReason.DISCONNECTED, code, message };
      case 130429:
      case 131056:
        return temporary(code);
      default:
        return err.status >= 500 ? temporary(code) : { kind: "failed", code, message };
    }
  }
  if (err instanceof EvolutionApiError) {
    const code = `EVO_${err.status}`;
    if (err.status === 400) {
      return /exists/i.test(message)
        ? { kind: "skipped", reason: CampaignSkipReason.NOT_ON_WHATSAPP, code, message }
        : { kind: "failed", code, message };
    }
    if (err.status === 401 || err.status === 404) {
      return { kind: "pause", reason: CampaignPauseReason.DISCONNECTED, code, message };
    }
    return temporary(code);
  }
  // Network errors, timeouts, storage hiccups.
  return temporary("NETWORK");
}

async function afterSend(
  campaign: CampaignRow,
  configId: string,
  recipient: RecipientRow,
  outcome: Outcome
): Promise<void> {
  const nextAt = new Date(Date.now() + randomGapSec(campaign) * 1000);

  if (outcome.kind === "sent") {
    const fresh = await prisma.campaignRecipient.findUnique({
      where: { id: recipient.id },
      select: { messageId: true },
    });
    let units: Prisma.Decimal | null = null;
    if (fresh?.messageId) {
      try {
        const charge = await chargeCampaignMessage({
          clinicId: campaign.clinicId,
          messageId: fresh.messageId,
        });
        units = charge.units;
        if (charge.alert) await notifyUnitAlert(campaign.clinicId, charge.alert);
      } catch (err) {
        // Already charged (a retry of a send that went through) — the unique
        // usage key refuses a second charge.
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002"))
          throw err;
      }
    }
    await prisma.campaignRecipient.update({
      where: { id: recipient.id },
      data: {
        status: RS.SENT,
        sentAt: new Date(),
        retryAt: null,
        errorCode: null,
        errorMessage: null,
        ...(units ? { unitsCharged: units } : {}),
      },
    });
    await setNext(campaign.id, configId, nextAt, { consecutiveFailures: 0 });
    return;
  }

  if (outcome.kind === "retry") {
    await prisma.campaignRecipient.update({
      where: { id: recipient.id },
      data: { retryAt: outcome.at, errorCode: outcome.code, errorMessage: outcome.message },
    });
  } else if (outcome.kind === "skipped") {
    await prisma.campaignRecipient.update({
      where: { id: recipient.id },
      data: {
        status: RS.SKIPPED,
        skipReason: outcome.reason,
        errorCode: outcome.code,
        errorMessage: outcome.message,
        retryAt: null,
      },
    });
    if (outcome.reason === CampaignSkipReason.OPTED_OUT) {
      await addOptOut({
        clinicId: campaign.clinicId,
        address: recipient.address,
        source: MarketingOptOutSource.META,
        campaignId: campaign.id,
      });
    }
  } else if (outcome.kind === "failed") {
    await prisma.campaignRecipient.update({
      where: { id: recipient.id },
      data: {
        status: RS.FAILED,
        errorCode: outcome.code,
        errorMessage: outcome.message,
        retryAt: null,
      },
    });
  } else {
    // pause: the recipient keeps its place (PENDING, retried after resume).
    await prisma.campaignRecipient.update({
      where: { id: recipient.id },
      data: { errorCode: outcome.code, errorMessage: outcome.message },
    });
    await pauseNumber(campaign.id, configId, outcome.reason);
    return;
  }

  // Skips are about the contact, not the number; failures and retries count
  // towards pausing a number that keeps failing.
  const countsAsFailure =
    outcome.kind === "failed" || (outcome.kind === "retry" && outcome.countsAsFailure);
  const row = await prisma.campaignNumber.update({
    where: { campaignId_whatsappConfigId: { campaignId: campaign.id, whatsappConfigId: configId } },
    data: {
      nextSendAt: outcome.kind === "skipped" ? new Date() : nextAt,
      consecutiveFailures: countsAsFailure ? { increment: 1 } : 0,
    },
    select: { consecutiveFailures: true },
  });
  if (row.consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
    await pauseNumber(campaign.id, configId, CampaignPauseReason.FAILURES);
  }
}

/** Is anything due? (Same condition as the pg_cron guard — used by the route.) */
export async function hasDueWork(): Promise<boolean> {
  const now = new Date();
  const [numbers, scheduled] = await Promise.all([
    prisma.campaignNumber.count({ where: { status: NS.SENDING, nextSendAt: { lte: now } } }),
    prisma.campaign.count({ where: { status: CS.SCHEDULED, scheduledAt: { lte: now } } }),
  ]);
  return numbers + scheduled > 0;
}
