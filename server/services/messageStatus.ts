import "server-only";
import {
  CampaignRecipientStatus as RS,
  CampaignSkipReason,
  MarketingOptOutSource,
  MessageDelivery,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MARKETING_LIMIT_RETRY_HOURS, formatAddress } from "@/lib/campaigns/shared";
import { DELIVERY_RANK, type DeliveryUpdate } from "@/lib/whatsapp/status";
import { addOptOut, removeOptOut } from "@/server/services/campaigns/optOut";
import { refundCampaignUnits } from "@/server/services/aiCredit";
import { attachHiddenId } from "@/server/services/conversationMerge";

/**
 * Delivery receipts from either provider (Meta `statuses`, Evolution
 * `messages.update`): moves a sent message's ticks forward — never back — and
 * mirrors them onto its campaign recipient.
 */
export async function applyDeliveryUpdates(
  clinicId: string,
  updates: DeliveryUpdate[]
): Promise<void> {
  for (const u of updates) {
    try {
      await applyOne(clinicId, u);
    } catch (err) {
      console.error("[status] failed to apply delivery update:", err);
    }
  }
}

const MESSAGE_RANK: Record<MessageDelivery, number> = {
  QUEUED: 0,
  FAILED: 0,
  SENT: 1,
  DELIVERED: 2,
  READ: 3,
};

async function applyOne(clinicId: string, u: DeliveryUpdate): Promise<void> {
  const message = await prisma.message.findFirst({
    where: { clinicId, whatsappMessageId: u.providerMessageId },
    select: {
      id: true,
      deliveryStatus: true,
      conversationId: true,
      conversation: { select: { whatsappUserId: true } },
      campaignRecipient: {
        select: {
          id: true,
          status: true,
          campaignId: true,
          address: true,
          unitsCharged: true,
          attempts: true,
        },
      },
    },
  });
  if (!message) return;
  // The receipt names the contact's hidden id: tie it to this (phone) thread
  // now, so their reply — which WhatsApp may send by hidden id only — lands
  // here instead of opening a second conversation.
  if (u.contactLid && !message.conversation.whatsappUserId) {
    await attachHiddenId(clinicId, message.conversationId, u.contactLid).catch((e) =>
      console.error("[status] failed to attach hidden id:", e)
    );
  }

  if (u.state === "FAILED") {
    // A failure after acceptance only counts while the message wasn't seen yet.
    if (MESSAGE_RANK[message.deliveryStatus] >= MESSAGE_RANK.DELIVERED) return;
    await prisma.message.update({
      where: { id: message.id },
      data: { deliveryStatus: MessageDelivery.FAILED },
    });
    const r = message.campaignRecipient;
    if (r) await recipientFailed(clinicId, r, u);
    return;
  }

  if (DELIVERY_RANK[u.state] > MESSAGE_RANK[message.deliveryStatus]) {
    await prisma.message.update({
      where: { id: message.id },
      data: { deliveryStatus: MessageDelivery[u.state] },
    });
  }
  const r = message.campaignRecipient;
  if (!r) return;
  const rank: Partial<Record<RS, number>> = { SENT: 1, DELIVERED: 2, READ: 3 };
  const current = rank[r.status];
  if (current === undefined || DELIVERY_RANK[u.state] <= current) {
    // Still fill the timestamps (a READ can arrive before its DELIVERED).
    if (current !== undefined && u.state === "DELIVERED") {
      await prisma.campaignRecipient.updateMany({
        where: { id: r.id, deliveredAt: null },
        data: { deliveredAt: u.at },
      });
    }
    return;
  }
  await prisma.campaignRecipient.update({
    where: { id: r.id },
    data: {
      status: RS[u.state],
      ...(u.state === "DELIVERED" ? { deliveredAt: u.at } : {}),
      ...(u.state === "READ" ? { readAt: u.at } : {}),
    },
  });
  if (u.state === "READ") {
    await prisma.campaignRecipient.updateMany({
      where: { id: r.id, deliveredAt: null },
      data: { deliveredAt: u.at },
    });
  }
}

async function recipientFailed(
  clinicId: string,
  r: {
    id: string;
    campaignId: string;
    address: string;
    unitsCharged: Prisma.Decimal | null;
    attempts: number;
  },
  u: DeliveryUpdate
): Promise<void> {
  const code = u.errorCode ?? null;
  const base = { errorCode: code ?? "FAILED", errorMessage: u.errorMessage ?? null };

  // It never reached the contact: give the units back.
  if (r.unitsCharged) {
    await refundCampaignUnits(
      clinicId,
      r.unitsCharged,
      `استرداد رسالة حملة لم تصل (${formatAddress(r.address)})`
    );
  }

  if (code === "131049" && r.attempts <= 1) {
    // Meta's per-person marketing limit: try once more tomorrow.
    await prisma.campaignRecipient.update({
      where: { id: r.id },
      data: {
        ...base,
        status: RS.PENDING,
        unitsCharged: null,
        sentAt: null,
        retryAt: new Date(Date.now() + MARKETING_LIMIT_RETRY_HOURS * 3600_000),
      },
    });
    await reopenNumber(r.campaignId, r.id);
    return;
  }
  if (code === "131050") {
    await addOptOut({
      clinicId,
      address: r.address,
      source: MarketingOptOutSource.META,
      campaignId: r.campaignId,
    });
    await prisma.campaignRecipient.update({
      where: { id: r.id },
      data: {
        ...base,
        status: RS.SKIPPED,
        skipReason: CampaignSkipReason.OPTED_OUT,
        unitsCharged: null,
      },
    });
    return;
  }
  if (code === "131026") {
    await prisma.campaignRecipient.update({
      where: { id: r.id },
      data: {
        ...base,
        status: RS.SKIPPED,
        skipReason: CampaignSkipReason.NOT_ON_WHATSAPP,
        unitsCharged: null,
      },
    });
    return;
  }
  await prisma.campaignRecipient.update({
    where: { id: r.id },
    data: { ...base, status: RS.FAILED, unitsCharged: null },
  });
}

/** A recipient went back to PENDING: make sure its number will send again. */
async function reopenNumber(campaignId: string, recipientId: string): Promise<void> {
  const r = await prisma.campaignRecipient.findUnique({
    where: { id: recipientId },
    select: { whatsappConfigId: true, retryAt: true },
  });
  if (!r) return;
  await prisma.campaignNumber.updateMany({
    where: { campaignId, whatsappConfigId: r.whatsappConfigId, status: "DONE" },
    data: { status: "SENDING", nextSendAt: r.retryAt, finishedAt: null },
  });
}

/** Meta's marketing-messages preference (the contact tapped stop / resume). */
export async function applyMarketingPreferences(
  clinicId: string,
  prefs: { phone: string; stop: boolean }[]
): Promise<void> {
  for (const p of prefs) {
    if (p.stop) await addOptOut({ clinicId, address: p.phone, source: MarketingOptOutSource.META });
    else await removeOptOut(clinicId, p.phone);
  }
}

/** An inbound message from a contact: stamp `repliedAt` on the campaign they
 *  got most recently (within its attribution window). */
export async function markCampaignReply(clinicId: string, conversationId: string): Promise<void> {
  const r = await prisma.campaignRecipient.findFirst({
    where: {
      clinicId,
      conversationId,
      repliedAt: null,
      status: { in: [RS.SENT, RS.DELIVERED, RS.READ] },
    },
    orderBy: { sentAt: "desc" },
    select: { id: true, sentAt: true, campaign: { select: { attributionDays: true } } },
  });
  if (!r?.sentAt) return;
  if (Date.now() - r.sentAt.getTime() > r.campaign.attributionDays * 86400_000) return;
  await prisma.campaignRecipient.update({ where: { id: r.id }, data: { repliedAt: new Date() } });
}
