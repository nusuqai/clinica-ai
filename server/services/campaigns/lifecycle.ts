import "server-only";
import {
  CampaignNumberStatus as NS,
  CampaignPauseReason,
  CampaignRecipientStatus as RS,
  CampaignStatus as CS,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PAUSE_REASON_LABEL } from "@/lib/campaigns/shared";
import { notifyCampaign } from "@/server/services/staff/notifications";

/**
 * Campaign state changes (docs/bulk-messages.md §7.2, §7.4). A number sends for
 * one campaign at a time: a campaign's number that is busy elsewhere stays
 * WAITING and is promoted when the number frees up.
 */

/** Numbers busy with another sending campaign. */
async function busyConfigIds(configIds: string[], exceptCampaignId: string): Promise<Set<string>> {
  if (configIds.length === 0) return new Set();
  const rows = await prisma.campaignNumber.findMany({
    where: {
      whatsappConfigId: { in: configIds },
      status: NS.SENDING,
      campaignId: { not: exceptCampaignId },
    },
    select: { whatsappConfigId: true },
  });
  return new Set(rows.map((r) => r.whatsappConfigId));
}

/** Starts (or restarts after a pause) the numbers of a RUNNING campaign that
 *  are free; the rest wait their turn. */
async function activateNumbers(campaignId: string, where: { pausedReason?: null } = {}) {
  const numbers = await prisma.campaignNumber.findMany({
    where: { campaignId, status: { in: [NS.WAITING, NS.PAUSED] }, ...where },
    select: { whatsappConfigId: true },
  });
  const busy = await busyConfigIds(
    numbers.map((n) => n.whatsappConfigId),
    campaignId
  );
  const now = new Date();
  for (const n of numbers) {
    const free = !busy.has(n.whatsappConfigId);
    await prisma.campaignNumber.update({
      where: { campaignId_whatsappConfigId: { campaignId, whatsappConfigId: n.whatsappConfigId } },
      data: free
        ? { status: NS.SENDING, pausedReason: null, nextSendAt: now, startedAt: now }
        : { status: NS.WAITING, pausedReason: null },
    });
  }
}

/** Starts a DRAFT / SCHEDULED campaign now. */
export async function startCampaign(campaignId: string): Promise<void> {
  const c = await prisma.campaign.updateMany({
    where: { id: campaignId, status: { in: [CS.DRAFT, CS.SCHEDULED] } },
    data: { status: CS.RUNNING, startedAt: new Date() },
  });
  if (c.count === 0) return;
  await activateNumbers(campaignId);
}

/** Staff paused it: every number stops; recipients keep their place. */
export async function pauseCampaign(campaignId: string): Promise<void> {
  const res = await prisma.campaign.updateMany({
    where: { id: campaignId, status: { in: [CS.RUNNING, CS.SCHEDULED] } },
    data: { status: CS.PAUSED, pausedAt: new Date() },
  });
  if (res.count === 0) return;
  const freed = await prisma.campaignNumber.findMany({
    where: { campaignId, status: NS.SENDING },
    select: { whatsappConfigId: true },
  });
  await prisma.campaignNumber.updateMany({
    where: { campaignId, status: { in: [NS.SENDING, NS.WAITING] } },
    data: { status: NS.PAUSED },
  });
  for (const f of freed) await promoteWaiting(f.whatsappConfigId);
}

/**
 * Resumes a paused campaign: numbers paused by staff or by running out of
 * units start again (a disconnected / failing number stays paused until it is
 * resumed on its own — resumeNumber).
 */
export async function resumeCampaign(campaignId: string): Promise<void> {
  const c = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { status: true, startedAt: true, scheduledAt: true },
  });
  if (!c || c.status !== CS.PAUSED) return;
  // A scheduled campaign paused before it started goes back to waiting for its time.
  if (!c.startedAt && c.scheduledAt && c.scheduledAt > new Date()) {
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: CS.SCHEDULED, pausedAt: null },
    });
    await prisma.campaignNumber.updateMany({
      where: { campaignId, status: NS.PAUSED },
      data: { status: NS.WAITING },
    });
    return;
  }
  await prisma.campaign.update({
    where: { id: campaignId },
    data: { status: CS.RUNNING, pausedAt: null, startedAt: c.startedAt ?? new Date() },
  });
  // Campaign-wide pauses (units, template) leave recipients PENDING, so only the
  // numbers' reason needs clearing; staff fixed the cause before resuming.
  await prisma.campaignNumber.updateMany({
    where: {
      campaignId,
      status: NS.PAUSED,
      pausedReason: { in: [CampaignPauseReason.UNITS_OUT, CampaignPauseReason.TEMPLATE_PAUSED] },
    },
    data: { pausedReason: null },
  });
  await activateNumbers(campaignId, { pausedReason: null });
}

/** Stops for good: what was sent stays, the rest is cancelled. */
export async function cancelCampaign(campaignId: string): Promise<void> {
  const res = await prisma.campaign.updateMany({
    where: { id: campaignId, status: { notIn: [CS.FINISHED, CS.CANCELLED] } },
    data: { status: CS.CANCELLED, cancelledAt: new Date() },
  });
  if (res.count === 0) return;
  const freed = await prisma.campaignNumber.findMany({
    where: { campaignId, status: NS.SENDING },
    select: { whatsappConfigId: true },
  });
  await prisma.campaignNumber.updateMany({
    where: { campaignId, status: { notIn: [NS.DONE] } },
    data: { status: NS.CANCELLED, finishedAt: new Date() },
  });
  await prisma.campaignRecipient.updateMany({
    where: { campaignId, status: { in: [RS.PENDING, RS.PAUSED] } },
    data: { status: RS.CANCELLED },
  });
  for (const f of freed) await promoteWaiting(f.whatsappConfigId);
}

/**
 * The system stopped one number of a campaign (disconnected, failures, units,
 * template). Its pending recipients become PAUSED — staff resume or move them.
 * UNITS_OUT and TEMPLATE_PAUSED affect every number, so they pause the whole
 * campaign.
 */
export async function pauseNumber(
  campaignId: string,
  configId: string,
  reason: CampaignPauseReason
): Promise<void> {
  const campaignWide =
    reason === CampaignPauseReason.UNITS_OUT || reason === CampaignPauseReason.TEMPLATE_PAUSED;
  const numbers = campaignWide
    ? await prisma.campaignNumber.findMany({
        where: { campaignId, status: { in: [NS.SENDING, NS.WAITING] } },
        select: { whatsappConfigId: true },
      })
    : [{ whatsappConfigId: configId }];

  for (const n of numbers) {
    await prisma.campaignNumber.updateMany({
      where: {
        campaignId,
        whatsappConfigId: n.whatsappConfigId,
        status: { in: [NS.SENDING, NS.WAITING] },
      },
      data: { status: NS.PAUSED, pausedReason: reason },
    });
    if (!campaignWide) {
      await prisma.campaignRecipient.updateMany({
        where: { campaignId, whatsappConfigId: n.whatsappConfigId, status: RS.PENDING },
        data: { status: RS.PAUSED },
      });
    }
    await promoteWaiting(n.whatsappConfigId);
  }
  if (campaignWide) {
    await prisma.campaign.updateMany({
      where: { id: campaignId, status: CS.RUNNING },
      data: { status: CS.PAUSED, pausedAt: new Date() },
    });
  }

  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { clinicId: true, name: true },
  });
  if (!campaign) return;
  const number = await prisma.whatsappConfig.findUnique({
    where: { id: configId },
    select: { phone: true },
  });
  const day = new Date().toISOString().slice(0, 13);
  await notifyCampaign({
    clinicId: campaign.clinicId,
    campaignId,
    event: "CAMPAIGN_PAUSED",
    text: `حملة «${campaign.name}» توقفت${campaignWide ? "" : ` على الرقم ${number?.phone ?? ""}`}: ${PAUSE_REASON_LABEL[reason]}`,
    key: `paused:${reason}:${configId}:${day}`,
  });
  if (!campaignWide) {
    const waiting = await prisma.campaignRecipient.count({
      where: { campaignId, whatsappConfigId: configId, status: RS.PAUSED },
    });
    if (waiting > 0) {
      await notifyCampaign({
        clinicId: campaign.clinicId,
        campaignId,
        event: "CAMPAIGN_NEEDS_ACTION",
        text: `حملة «${campaign.name}»: ${waiting} مستلم متوقف ينتظر الاستئناف أو النقل لرقم آخر`,
        key: `needs:${configId}:${day}`,
      });
    }
  }
}

/** A number disconnected (Evolution `close`): pause it in every campaign using it. */
export async function pauseCampaignsOnNumber(configId: string): Promise<void> {
  const rows = await prisma.campaignNumber.findMany({
    where: { whatsappConfigId: configId, status: { in: [NS.SENDING, NS.WAITING] } },
    select: { campaignId: true },
  });
  for (const r of rows) await pauseNumber(r.campaignId, configId, CampaignPauseReason.DISCONNECTED);
}

/** Staff resume one paused number (e.g. after re-linking the phone). */
export async function resumeNumber(campaignId: string, configId: string): Promise<void> {
  await prisma.campaignRecipient.updateMany({
    where: { campaignId, whatsappConfigId: configId, status: RS.PAUSED },
    data: { status: RS.PENDING },
  });
  await prisma.campaignNumber.updateMany({
    where: { campaignId, whatsappConfigId: configId, status: NS.PAUSED },
    data: { pausedReason: null, consecutiveFailures: 0 },
  });
  const c = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { status: true },
  });
  if (c?.status === CS.RUNNING) await activateNumbers(campaignId, { pausedReason: null });
}

/**
 * Moves paused (or still pending) recipients to another number of the same
 * provider; adds that number to the campaign when it isn't in it yet.
 */
export async function moveRecipients(args: {
  campaignId: string;
  fromConfigId: string;
  toConfigId: string;
  /** null = every paused recipient of `fromConfigId`. */
  recipientIds: string[] | null;
}): Promise<number> {
  const { campaignId, fromConfigId, toConfigId } = args;
  const moved = await prisma.campaignRecipient.updateMany({
    where: {
      campaignId,
      whatsappConfigId: fromConfigId,
      status: { in: [RS.PAUSED, RS.PENDING] },
      ...(args.recipientIds ? { id: { in: args.recipientIds } } : {}),
    },
    data: { whatsappConfigId: toConfigId, status: RS.PENDING },
  });
  await prisma.campaignNumber.upsert({
    where: { campaignId_whatsappConfigId: { campaignId, whatsappConfigId: toConfigId } },
    update: {},
    create: { campaignId, whatsappConfigId: toConfigId, status: NS.WAITING },
  });
  // The target number may have finished already: give it work again.
  await prisma.campaignNumber.updateMany({
    where: { campaignId, whatsappConfigId: toConfigId, status: NS.DONE },
    data: { status: NS.WAITING, finishedAt: null },
  });
  // The source number has nothing left: it's done.
  await finishNumberIfEmpty(campaignId, fromConfigId);
  const c = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { status: true },
  });
  if (c?.status === CS.RUNNING) await activateNumbers(campaignId, { pausedReason: null });
  return moved.count;
}

/** A number with nothing pending or paused is DONE; then the campaign may be. */
export async function finishNumberIfEmpty(campaignId: string, configId: string): Promise<boolean> {
  const left = await prisma.campaignRecipient.count({
    where: { campaignId, whatsappConfigId: configId, status: { in: [RS.PENDING, RS.PAUSED] } },
  });
  if (left > 0) return false;
  const res = await prisma.campaignNumber.updateMany({
    where: { campaignId, whatsappConfigId: configId, status: { notIn: [NS.DONE, NS.CANCELLED] } },
    data: { status: NS.DONE, finishedAt: new Date(), nextSendAt: null },
  });
  if (res.count > 0) await promoteWaiting(configId);
  await finishCampaignIfDone(campaignId);
  return true;
}

/** Every number done → the campaign is FINISHED (and staff are told). */
export async function finishCampaignIfDone(campaignId: string): Promise<void> {
  const open = await prisma.campaignNumber.count({
    where: { campaignId, status: { notIn: [NS.DONE, NS.CANCELLED] } },
  });
  if (open > 0) return;
  const res = await prisma.campaign.updateMany({
    where: { id: campaignId, status: { in: [CS.RUNNING, CS.PAUSED] } },
    data: { status: CS.FINISHED, finishedAt: new Date() },
  });
  if (res.count === 0) return;
  const c = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { clinicId: true, name: true },
  });
  if (!c) return;
  const [sent, failed] = await Promise.all([
    prisma.campaignRecipient.count({
      where: { campaignId, status: { in: [RS.SENT, RS.DELIVERED, RS.READ] } },
    }),
    prisma.campaignRecipient.count({ where: { campaignId, status: RS.FAILED } }),
  ]);
  await notifyCampaign({
    clinicId: c.clinicId,
    campaignId,
    event: "CAMPAIGN_FINISHED",
    text: `انتهت حملة «${c.name}»: أُرسلت ${sent} رسالة${failed ? `، وفشلت ${failed}` : ""}`,
    key: "finished",
  });
}

/** A number freed up: the oldest campaign waiting for it starts sending. */
export async function promoteWaiting(configId: string): Promise<void> {
  const busy = await prisma.campaignNumber.count({
    where: { whatsappConfigId: configId, status: NS.SENDING },
  });
  if (busy > 0) return;
  const next = await prisma.campaignNumber.findFirst({
    where: { whatsappConfigId: configId, status: NS.WAITING, campaign: { status: CS.RUNNING } },
    orderBy: { campaign: { startedAt: "asc" } },
    select: { campaignId: true },
  });
  if (!next) return;
  const now = new Date();
  await prisma.campaignNumber.update({
    where: {
      campaignId_whatsappConfigId: { campaignId: next.campaignId, whatsappConfigId: configId },
    },
    data: { status: NS.SENDING, nextSendAt: now, startedAt: now },
  });
}
