import "server-only";
import {
  CampaignNumberStatus as NS,
  CampaignRecipientSource,
  CampaignRecipientStatus as RS,
  CampaignStatus as CS,
  Prisma,
  WhatsappProvider,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  CAMPAIGN_DEFAULTS,
  estimateSeconds,
  hhmmToMinutes,
  pacingCheck,
} from "@/lib/campaigns/shared";
import { getClinicUnitPrices } from "@/server/services/aiCredit";
import { resolveAudience, type NumberList, type ResolvedRecipient } from "./audience";
import { startCampaign } from "./lifecycle";

/**
 * Creating campaigns, and what the campaign pages show
 * (docs/bulk-messages.md §5, §8, §9).
 */

export interface CampaignSettings {
  gapMinSec: number;
  gapMaxSec: number;
  dailyCap: number;
  hoursEnabled: boolean;
  hoursStart: string;
  hoursEnd: string;
  cooldownDays: number;
  attributionDays: number;
  appendOptOutLine: boolean;
  includeOptedOut: boolean;
}

/** The form starts from the clinic's last campaign (else the defaults). */
export async function lastCampaignSettings(clinicId: string): Promise<CampaignSettings> {
  const last = await prisma.campaign.findFirst({
    where: { clinicId },
    orderBy: { createdAt: "desc" },
  });
  if (!last) return { ...CAMPAIGN_DEFAULTS };
  return {
    gapMinSec: last.gapMinSec,
    gapMaxSec: last.gapMaxSec,
    dailyCap: last.dailyCap,
    hoursEnabled: last.hoursEnabled,
    hoursStart: last.hoursStart ?? CAMPAIGN_DEFAULTS.hoursStart,
    hoursEnd: last.hoursEnd ?? CAMPAIGN_DEFAULTS.hoursEnd,
    cooldownDays: last.cooldownDays,
    attributionDays: last.attributionDays,
    appendOptOutLine: last.appendOptOutLine,
    includeOptedOut: last.includeOptedOut,
  };
}

export interface CampaignDraft extends CampaignSettings {
  name: string;
  provider: WhatsappProvider;
  lists: NumberList[];
  texts: string[];
  media: {
    path: string;
    kind: "image" | "video" | "document";
    mime: string;
    name: string | null;
  } | null;
  template: {
    name: string;
    language: string;
    category: string;
    body: string;
    values: string[];
  } | null;
  /** null = start now. */
  scheduledAt: Date | null;
}

export const MAX_TEXT_VARIANTS = 3;
export const MAX_TEXT_LENGTH = 4000;

/** Settings / content problems, in Arabic, for the form. Empty = valid. */
export function validateDraft(d: CampaignDraft): string[] {
  const errors: string[] = [];
  if (!d.name.trim()) errors.push("اكتب اسماً للحملة");
  const texts = d.texts.map((t) => t.trim()).filter(Boolean);
  if (texts.length === 0) errors.push("اكتب نص الرسالة");
  if (texts.length > MAX_TEXT_VARIANTS) errors.push(`الحد الأقصى ${MAX_TEXT_VARIANTS} صيغ للرسالة`);
  if (texts.some((t) => t.length > MAX_TEXT_LENGTH)) errors.push("نص الرسالة أطول من المسموح");
  if (d.provider === WhatsappProvider.META_CLOUD && !d.template) {
    errors.push("اختر قالباً معتمداً يُرسل لمن هم خارج نافذة 24 ساعة");
  }
  if (d.template && d.template.values.some((v) => !v.trim())) errors.push("املأ كل متغيرات القالب");
  if (d.lists.length === 0) errors.push("اختر رقماً واحداً على الأقل للإرسال");
  if (d.gapMinSec < 5) errors.push("أقل فاصل بين الرسائل 5 ثوانٍ");
  if (d.gapMaxSec < d.gapMinSec) errors.push("أقصى فاصل يجب أن يكون أكبر من أو يساوي أقل فاصل");
  if (d.dailyCap < 1) errors.push("الحد اليومي يجب أن يكون 1 على الأقل");
  if (d.hoursEnabled) {
    const s = hhmmToMinutes(d.hoursStart);
    const e = hhmmToMinutes(d.hoursEnd);
    if (s === null || e === null) errors.push("ساعات الإرسال غير صحيحة");
    else if (s === e) errors.push("بداية ساعات الإرسال ونهايتها متساويتان");
  }
  const pace = pacingCheck(d);
  if (errors.length === 0 && !pace.capReachable) {
    errors.push(
      `الحد اليومي (${d.dailyCap}) لا يمكن الوصول إليه بهذا الفاصل وساعات الإرسال — الأقصى ${pace.maxPerDay} رسالة يومياً لكل رقم`
    );
  }
  if (d.cooldownDays < 0 || d.cooldownDays > 365)
    errors.push("مدة الاستبعاد بين الحملات غير صحيحة");
  if (d.attributionDays < 1 || d.attributionDays > 90) errors.push("مدة احتساب الحجوزات غير صحيحة");
  if (d.scheduledAt && d.scheduledAt.getTime() < Date.now() - 60_000)
    errors.push("موعد الجدولة في الماضي");
  return errors;
}

export interface CostEstimate {
  sendable: number;
  skipped: number;
  unitPrice: number;
  units: number;
  balance: number;
  enoughUnits: boolean;
  /** Official only: how many get the template (paid by Meta) vs free-form. */
  templateCount: number;
  freeFormCount: number;
  /** Meta's charge for the templates, when rates are known. */
  metaCost: { amount: number; currency: string; unknownCount: number } | null;
}

/** Meta's per-message rate for a phone, by the longest matching calling code. */
async function metaRates(): Promise<
  { code: string; marketing: number; utility: number; currency: string }[]
> {
  const rows = await prisma.metaMessageRate.findMany();
  return rows
    .map((r) => ({
      code: r.callingCode,
      marketing: r.marketingRate.toNumber(),
      utility: r.utilityRate.toNumber(),
      currency: r.currency,
    }))
    .sort((a, b) => b.code.length - a.code.length);
}

export async function estimateCost(
  clinicId: string,
  recipients: ResolvedRecipient[],
  templateCategory: string | null
): Promise<CostEstimate> {
  const sendable = recipients.filter((r) => !r.skipReason);
  const prices = await getClinicUnitPrices(clinicId);
  const credit = await prisma.clinicAiCredit.findUnique({
    where: { clinicId },
    select: { unitBalance: true },
  });
  const unitPrice = prices.campaign.toNumber();
  const units = Math.round(unitPrice * sendable.length * 100) / 100;
  const balance = credit?.unitBalance.toNumber() ?? 0;

  const templated = sendable.filter((r) => r.needsTemplate);
  let metaCost: CostEstimate["metaCost"] = null;
  if (templated.length > 0) {
    const rates = await metaRates();
    let amount = 0;
    let unknownCount = 0;
    let currency = "USD";
    for (const r of templated) {
      const rate = rates.find((x) => r.address.startsWith(x.code));
      if (!rate) {
        unknownCount++;
        continue;
      }
      currency = rate.currency;
      amount += templateCategory === "UTILITY" ? rate.utility : rate.marketing;
    }
    metaCost = { amount: Math.round(amount * 10000) / 10000, currency, unknownCount };
  }

  return {
    sendable: sendable.length,
    skipped: recipients.length - sendable.length,
    unitPrice,
    units,
    balance,
    enoughUnits: balance >= units,
    templateCount: templated.length,
    freeFormCount: sendable.length - templated.length,
    metaCost,
  };
}

/** Preview for the form: the merged audience with exclusions, and the cost. */
export async function previewCampaign(clinicId: string, d: CampaignDraft) {
  const audience = await resolveAudience(clinicId, d.lists, {
    provider: d.provider,
    includeOptedOut: d.includeOptedOut,
    cooldownDays: d.cooldownDays,
    checkWhatsapp: true,
  });
  const cost = await estimateCost(clinicId, audience.recipients, d.template?.category ?? null);
  const perNumber = d.lists.map((l) => {
    const mine = audience.recipients.filter((r) => r.whatsappConfigId === l.whatsappConfigId);
    const sendable = mine.filter((r) => !r.skipReason).length;
    return {
      whatsappConfigId: l.whatsappConfigId,
      sendable,
      skipped: mine.length - sendable,
      etaSeconds: estimateSeconds(sendable, d),
    };
  });
  const skippedByReason: Record<string, number> = {};
  for (const r of audience.recipients) {
    if (r.skipReason) skippedByReason[r.skipReason] = (skippedByReason[r.skipReason] ?? 0) + 1;
  }
  return {
    cost,
    perNumber,
    skippedByReason,
    duplicatesMerged: audience.duplicatesMerged,
    invalidPasted: audience.invalidPasted,
    recipients: audience.recipients,
  };
}

export type CreateCampaignResult =
  { ok: true; campaignId: string } | { ok: false; errors: string[] };

export async function createCampaign(
  clinicId: string,
  createdById: string,
  d: CampaignDraft
): Promise<CreateCampaignResult> {
  const errors = validateDraft(d);
  if (errors.length) return { ok: false, errors };

  const preview = await previewCampaign(clinicId, d);
  if (preview.cost.sendable === 0)
    return { ok: false, errors: ["لا يوجد مستلم واحد يمكن الإرسال له"] };
  if (!preview.cost.enoughUnits) {
    return {
      ok: false,
      errors: [
        `رصيد الوحدات (${preview.cost.balance}) لا يكفي للحملة (${preview.cost.units} وحدة) — اطلب شحن الرصيد أو قلل المستلمين`,
      ],
    };
  }

  const texts = d.texts.map((t) => t.trim()).filter(Boolean);
  const campaign = await prisma.$transaction(
    async (tx) => {
      const c = await tx.campaign.create({
        data: {
          clinicId,
          name: d.name.trim(),
          provider: d.provider,
          status: d.scheduledAt ? CS.SCHEDULED : CS.DRAFT,
          texts,
          mediaPath: d.media?.path ?? null,
          mediaKind: d.media?.kind ?? null,
          mediaMime: d.media?.mime ?? null,
          mediaName: d.media?.name ?? null,
          templateName: d.template?.name ?? null,
          templateLanguage: d.template?.language ?? null,
          templateCategory: d.template?.category ?? null,
          templateValues: d.template?.values ?? [],
          templateBody: d.template?.body ?? null,
          appendOptOutLine: d.appendOptOutLine,
          includeOptedOut: d.includeOptedOut,
          gapMinSec: d.gapMinSec,
          gapMaxSec: d.gapMaxSec,
          dailyCap: d.dailyCap,
          hoursEnabled: d.hoursEnabled,
          hoursStart: d.hoursStart,
          hoursEnd: d.hoursEnd,
          cooldownDays: d.cooldownDays,
          attributionDays: d.attributionDays,
          scheduledAt: d.scheduledAt,
          createdById,
        },
      });
      const usedConfigs = new Set(preview.recipients.map((r) => r.whatsappConfigId));
      await tx.campaignNumber.createMany({
        data: [...usedConfigs].map((whatsappConfigId) => ({
          campaignId: c.id,
          whatsappConfigId,
          status: NS.WAITING,
        })),
      });
      const rows: Prisma.CampaignRecipientCreateManyInput[] = preview.recipients.map((r) => ({
        clinicId,
        campaignId: c.id,
        whatsappConfigId: r.whatsappConfigId,
        address: r.address,
        name: r.name,
        source:
          r.source === "PASTED" ? CampaignRecipientSource.PASTED : CampaignRecipientSource.CONTACT,
        profileId: r.profileId,
        conversationId: r.conversationId,
        status: r.skipReason ? RS.SKIPPED : RS.PENDING,
        skipReason: r.skipReason,
      }));
      for (let i = 0; i < rows.length; i += 1000) {
        await tx.campaignRecipient.createMany({ data: rows.slice(i, i + 1000) });
      }
      return c;
    },
    { timeout: 60_000 }
  );

  // Numbers whose whole list was skipped have nothing to send.
  const empty = await prisma.campaignNumber.findMany({
    where: { campaignId: campaign.id },
    select: { whatsappConfigId: true },
  });
  for (const n of empty) {
    const left = await prisma.campaignRecipient.count({
      where: { campaignId: campaign.id, whatsappConfigId: n.whatsappConfigId, status: RS.PENDING },
    });
    if (left === 0) {
      await prisma.campaignNumber.update({
        where: {
          campaignId_whatsappConfigId: {
            campaignId: campaign.id,
            whatsappConfigId: n.whatsappConfigId,
          },
        },
        data: { status: NS.DONE, finishedAt: new Date() },
      });
    }
  }

  if (!d.scheduledAt) await startCampaign(campaign.id);
  return { ok: true, campaignId: campaign.id };
}

// ─── Reading ─────────────────────────────────────────────────────────────────

const SENT_STATUSES = [RS.SENT, RS.DELIVERED, RS.READ];

export async function listCampaigns(clinicId: string) {
  const campaigns = await prisma.campaign.findMany({
    where: { clinicId },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      name: true,
      provider: true,
      status: true,
      scheduledAt: true,
      startedAt: true,
      finishedAt: true,
      createdAt: true,
      createdBy: { select: { fullName: true } },
      numbers: { select: { status: true, pausedReason: true } },
    },
  });
  if (campaigns.length === 0) return [];
  const counts = await prisma.campaignRecipient.groupBy({
    by: ["campaignId", "status"],
    where: { campaignId: { in: campaigns.map((c) => c.id) } },
    _count: { _all: true },
  });
  const appts = await prisma.appointment.groupBy({
    by: ["campaignRecipientId"],
    where: { campaignRecipient: { campaignId: { in: campaigns.map((c) => c.id) } } },
    _count: { _all: true },
  });
  const recipientCampaign = appts.length
    ? new Map(
        (
          await prisma.campaignRecipient.findMany({
            where: { id: { in: appts.map((a) => a.campaignRecipientId!).filter(Boolean) } },
            select: { id: true, campaignId: true },
          })
        ).map((r) => [r.id, r.campaignId])
      )
    : new Map<string, string>();

  return campaigns.map((c) => {
    const mine = counts.filter((x) => x.campaignId === c.id);
    const n = (s: RS[]) =>
      mine.filter((x) => s.includes(x.status)).reduce((a, x) => a + x._count._all, 0);
    const bookings = appts
      .filter((a) => a.campaignRecipientId && recipientCampaign.get(a.campaignRecipientId) === c.id)
      .reduce((a, x) => a + x._count._all, 0);
    return {
      id: c.id,
      name: c.name,
      provider: c.provider,
      status: c.status,
      scheduledAt: c.scheduledAt?.toISOString() ?? null,
      startedAt: c.startedAt?.toISOString() ?? null,
      finishedAt: c.finishedAt?.toISOString() ?? null,
      createdAt: c.createdAt.toISOString(),
      createdBy: c.createdBy?.fullName ?? null,
      total: n(Object.values(RS)),
      sent: n(SENT_STATUSES),
      pending: n([RS.PENDING, RS.PAUSED]),
      failed: n([RS.FAILED]),
      skipped: n([RS.SKIPPED]),
      bookings,
      needsAction: c.numbers.some((x) => x.status === NS.PAUSED && x.pausedReason !== null),
    };
  });
}

export type CampaignListItem = Awaited<ReturnType<typeof listCampaigns>>[number];

export async function getCampaignDetail(clinicId: string, campaignId: string) {
  const c = await prisma.campaign.findFirst({
    where: { id: campaignId, clinicId },
    include: {
      createdBy: { select: { fullName: true } },
      numbers: {
        include: {
          whatsappConfig: {
            select: { id: true, phone: true, provider: true, branch: { select: { name: true } } },
          },
        },
      },
    },
  });
  if (!c) return null;

  const [byNumber, replied, unitsAgg, optOuts, skipped, appointments, aiUnits] = await Promise.all([
    prisma.campaignRecipient.groupBy({
      by: ["whatsappConfigId", "status"],
      where: { campaignId },
      _count: { _all: true },
    }),
    prisma.campaignRecipient.count({ where: { campaignId, repliedAt: { not: null } } }),
    prisma.campaignRecipient.aggregate({ where: { campaignId }, _sum: { unitsCharged: true } }),
    prisma.marketingOptOut.count({ where: { campaignId } }),
    prisma.campaignRecipient.groupBy({
      by: ["skipReason"],
      where: { campaignId, status: RS.SKIPPED },
      _count: { _all: true },
    }),
    prisma.appointment.findMany({
      where: { campaignRecipient: { campaignId } },
      select: { status: true, estimatedTotal: true, finalTotal: true },
    }),
    // AI replies the campaign caused: REPLY usage in recipients' conversations
    // within the attribution window after their campaign message.
    prisma.$queryRaw<{ units: number | null }[]>`
      SELECT COALESCE(SUM(u."unitsCharged"), 0)::float8 AS units
        FROM "campaign_recipients" r
        JOIN "messages" m ON m."conversationId" = r."conversationId"
        JOIN "ai_usage_logs" u ON u."messageId" = m."id"
       WHERE r."campaignId" = ${campaignId}::uuid
         AND r."sentAt" IS NOT NULL
         AND u."kind" = 'REPLY'
         AND u."createdAt" > r."sentAt"
         AND u."createdAt" <= r."sentAt" + make_interval(days => ${c.attributionDays}::int)`,
  ]);

  const count = (configId: string | null, statuses: RS[]) =>
    byNumber
      .filter(
        (x) => (configId === null || x.whatsappConfigId === configId) && statuses.includes(x.status)
      )
      .reduce((a, x) => a + x._count._all, 0);

  const numbers = c.numbers.map((n) => {
    const pending = count(n.whatsappConfigId, [RS.PENDING]);
    return {
      whatsappConfigId: n.whatsappConfigId,
      phone: n.whatsappConfig.phone,
      branch: n.whatsappConfig.branch?.name ?? null,
      status: n.status,
      pausedReason: n.pausedReason,
      nextSendAt: n.nextSendAt?.toISOString() ?? null,
      total: count(n.whatsappConfigId, Object.values(RS)),
      sent: count(n.whatsappConfigId, SENT_STATUSES),
      pending,
      paused: count(n.whatsappConfigId, [RS.PAUSED]),
      failed: count(n.whatsappConfigId, [RS.FAILED]),
      skipped: count(n.whatsappConfigId, [RS.SKIPPED]),
      etaSeconds:
        n.status === NS.SENDING || n.status === NS.WAITING ? estimateSeconds(pending, c) : 0,
    };
  });

  const revenue = appointments
    .filter((a) => a.status === "COMPLETED")
    .reduce((a, x) => a + ((x.finalTotal ?? x.estimatedTotal)?.toNumber() ?? 0), 0);

  return {
    id: c.id,
    name: c.name,
    provider: c.provider,
    status: c.status,
    texts: c.texts,
    media: c.mediaPath ? { kind: c.mediaKind, name: c.mediaName } : null,
    template: c.templateName
      ? { name: c.templateName, language: c.templateLanguage, body: c.templateBody }
      : null,
    settings: {
      gapMinSec: c.gapMinSec,
      gapMaxSec: c.gapMaxSec,
      dailyCap: c.dailyCap,
      hoursEnabled: c.hoursEnabled,
      hoursStart: c.hoursStart,
      hoursEnd: c.hoursEnd,
      cooldownDays: c.cooldownDays,
      attributionDays: c.attributionDays,
      appendOptOutLine: c.appendOptOutLine,
      includeOptedOut: c.includeOptedOut,
    },
    scheduledAt: c.scheduledAt?.toISOString() ?? null,
    startedAt: c.startedAt?.toISOString() ?? null,
    pausedAt: c.pausedAt?.toISOString() ?? null,
    finishedAt: c.finishedAt?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
    createdBy: c.createdBy?.fullName ?? null,
    numbers,
    totals: {
      total: count(null, Object.values(RS)),
      sent: count(null, SENT_STATUSES),
      delivered: count(null, [RS.DELIVERED, RS.READ]),
      read: count(null, [RS.READ]),
      replied,
      failed: count(null, [RS.FAILED]),
      skipped: count(null, [RS.SKIPPED]),
      pending: count(null, [RS.PENDING]),
      paused: count(null, [RS.PAUSED]),
      cancelled: count(null, [RS.CANCELLED]),
      optedOut: optOuts,
    },
    skippedByReason: Object.fromEntries(
      skipped.map((s) => [s.skipReason ?? "OTHER", s._count._all])
    ),
    units: {
      campaign: unitsAgg._sum.unitsCharged?.toNumber() ?? 0,
      aiReplies: aiUnits[0]?.units ?? 0,
    },
    bookings: {
      count: appointments.length,
      completed: appointments.filter((a) => a.status === "COMPLETED").length,
      revenue: Math.round(revenue * 100) / 100,
    },
    etaSeconds: Math.max(0, ...numbers.map((n) => n.etaSeconds)),
  };
}

export type CampaignDetail = NonNullable<Awaited<ReturnType<typeof getCampaignDetail>>>;

/** The recipients table on the campaign page (filterable by status / number). */
export async function listCampaignRecipients(
  clinicId: string,
  campaignId: string,
  filter: {
    status?: RS | null;
    whatsappConfigId?: string | null;
    query?: string | null;
    page?: number;
  }
) {
  const pageSize = 50;
  const page = Math.max(0, filter.page ?? 0);
  const q = filter.query?.trim();
  const where: Prisma.CampaignRecipientWhereInput = {
    clinicId,
    campaignId,
    ...(filter.status ? { status: filter.status } : {}),
    ...(filter.whatsappConfigId ? { whatsappConfigId: filter.whatsappConfigId } : {}),
    ...(q
      ? {
          OR: [
            { address: { contains: q.replace(/\D/g, "") || q } },
            { name: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.campaignRecipient.findMany({
      where,
      orderBy: [{ sentAt: { sort: "desc", nulls: "last" } }, { createdAt: "asc" }],
      skip: page * pageSize,
      take: pageSize,
      select: {
        id: true,
        address: true,
        name: true,
        status: true,
        skipReason: true,
        whatsappConfigId: true,
        usedTemplate: true,
        errorCode: true,
        errorMessage: true,
        sentAt: true,
        deliveredAt: true,
        readAt: true,
        repliedAt: true,
        conversationId: true,
        _count: { select: { appointments: true } },
      },
    }),
    prisma.campaignRecipient.count({ where }),
  ]);
  return {
    total,
    page,
    pageSize,
    rows: rows.map((r) => ({
      ...r,
      sentAt: r.sentAt?.toISOString() ?? null,
      deliveredAt: r.deliveredAt?.toISOString() ?? null,
      readAt: r.readAt?.toISOString() ?? null,
      repliedAt: r.repliedAt?.toISOString() ?? null,
      bookings: r._count.appointments,
    })),
  };
}
