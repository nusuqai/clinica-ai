import "server-only";
import {
  CampaignRecipientStatus as RS,
  CampaignSkipReason,
  CampaignStatus as CS,
  Prisma,
  WhatsappProvider,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isValidPhone, phoneFromChat } from "@/lib/phone";
import * as evolution from "@/lib/evolution/client";
import { optedOutPhones } from "./optOut";

/**
 * Who a campaign can reach (docs/bulk-messages.md §4): the clinic's WhatsApp
 * contacts, with what the picker filters on, plus pasted numbers. Each number
 * of the campaign gets its own list (Way 2); `resolveAudience` merges them,
 * settles overlaps and applies the automatic exclusions.
 */

export interface CampaignContact {
  conversationId: string;
  phone: string;
  name: string;
  profileId: string | null;
  /** The clinic number the contact last wrote to. */
  lastConfigId: string | null;
  lastInboundAt: string | null;
  /** Where they visit most (completed visits), or the manual override. */
  homeBranchId: string | null;
  homeBranchManual: boolean;
  completedVisits: number;
  lastVisitAt: string | null;
  /** Any appointment at all (booked, even if never completed). */
  everBooked: boolean;
}

interface ContactRow {
  conversationId: string;
  phone: string;
  name: string | null;
  profileId: string | null;
  lastConfigId: string | null;
  lastInboundAt: Date | null;
  homeBranchId: string | null;
  homeBranchManual: boolean | null;
  completedVisits: number;
  lastVisitAt: Date | null;
  totalAppointments: number;
}

/** Every WhatsApp contact of the clinic (customers only, with a phone). */
export async function listCampaignContacts(clinicId: string): Promise<CampaignContact[]> {
  const rows = await prisma.$queryRaw<ContactRow[]>`
    WITH conv AS (
      SELECT c."id", c."whatsappPhone", c."whatsappName", c."userId"
        FROM "conversations" c
       WHERE c."clinicId" = ${clinicId}::uuid
         AND c."channel" = 'WHATSAPP'
         AND c."kind" = 'CUSTOMER'
         AND c."whatsappPhone" IS NOT NULL
    ),
    lastin AS (
      SELECT DISTINCT ON (m."conversationId") m."conversationId", m."whatsappConfigId", m."createdAt"
        FROM "messages" m
        JOIN conv ON conv."id" = m."conversationId"
       WHERE m."senderType" = 'USER' AND m."whatsappConfigId" IS NOT NULL
       ORDER BY m."conversationId", m."createdAt" DESC
    ),
    visits AS (
      SELECT a."patientId",
             count(*) FILTER (WHERE a."status" = 'COMPLETED')::int AS completed,
             max(a."completedAt") FILTER (WHERE a."status" = 'COMPLETED') AS "lastVisit",
             count(*)::int AS total
        FROM "appointments" a
       WHERE a."clinicId" = ${clinicId}::uuid
       GROUP BY a."patientId"
    ),
    home AS (
      SELECT DISTINCT ON (t."patientId") t."patientId", t."branchId"
        FROM (
          SELECT a."patientId", a."branchId", count(*) AS n, max(a."completedAt") AS last
            FROM "appointments" a
           WHERE a."clinicId" = ${clinicId}::uuid
             AND a."status" = 'COMPLETED'
             AND a."branchId" IS NOT NULL
           GROUP BY a."patientId", a."branchId"
        ) t
       ORDER BY t."patientId", t.n DESC, t.last DESC NULLS LAST
    )
    SELECT conv."id"::text                       AS "conversationId",
           conv."whatsappPhone"                  AS "phone",
           COALESCE(p."fullName", conv."whatsappName") AS "name",
           conv."userId"::text                   AS "profileId",
           lastin."whatsappConfigId"::text       AS "lastConfigId",
           lastin."createdAt"                    AS "lastInboundAt",
           (CASE WHEN cm."homeBranchManual" THEN cm."homeBranchId" ELSE home."branchId" END)::text AS "homeBranchId",
           cm."homeBranchManual"                 AS "homeBranchManual",
           COALESCE(visits.completed, 0)         AS "completedVisits",
           visits."lastVisit"                    AS "lastVisitAt",
           COALESCE(visits.total, 0)             AS "totalAppointments"
      FROM conv
      LEFT JOIN "profiles" p       ON p."id" = conv."userId"
      LEFT JOIN lastin             ON lastin."conversationId" = conv."id"
      LEFT JOIN visits             ON visits."patientId" = conv."userId"
      LEFT JOIN home               ON home."patientId" = conv."userId"
      LEFT JOIN "clinic_members" cm ON cm."userId" = conv."userId" AND cm."clinicId" = ${clinicId}::uuid
     ORDER BY lastin."createdAt" DESC NULLS LAST
     LIMIT 20000`;

  return rows.map((r) => ({
    conversationId: r.conversationId,
    phone: r.phone,
    name: r.name?.trim() || r.phone,
    profileId: r.profileId,
    lastConfigId: r.lastConfigId,
    lastInboundAt: r.lastInboundAt?.toISOString() ?? null,
    homeBranchId: r.homeBranchId,
    homeBranchManual: !!r.homeBranchManual,
    completedVisits: r.completedVisits,
    lastVisitAt: r.lastVisitAt?.toISOString() ?? null,
    everBooked: r.totalAppointments > 0,
  }));
}

/** Staff pin a patient's home branch (null = back to "most visited"). */
export async function setHomeBranch(
  clinicId: string,
  profileId: string,
  branchId: string | null
): Promise<boolean> {
  if (branchId) {
    const ok = await prisma.branch.count({ where: { id: branchId, clinicId } });
    if (!ok) return false;
  }
  const res = await prisma.clinicMember.updateMany({
    where: { clinicId, userId: profileId },
    data: { homeBranchId: branchId, homeBranchManual: branchId !== null },
  });
  return res.count > 0;
}

/** Splits pasted text (one per line, or commas / spaces) into valid phones. */
export function parsePastedPhones(raw: string): { valid: string[]; invalid: string[] } {
  const valid = new Set<string>();
  const invalid: string[] = [];
  for (const token of raw.split(/[\n,;،]+/)) {
    const t = token.trim();
    if (!t) continue;
    const phone = phoneFromChat(t.replace(/^\+/, "").replace(/^00/, ""));
    if (phone) valid.add(phone);
    else invalid.push(t);
  }
  return { valid: [...valid], invalid };
}

// ─── Resolving the lists ─────────────────────────────────────────────────────

export interface NumberList {
  whatsappConfigId: string;
  /** Contacts picked for this number (conversation ids). */
  conversationIds: string[];
  /** Pasted phones (digits) for this number. */
  pastedPhones: string[];
}

export interface AudienceOptions {
  provider: WhatsappProvider;
  includeOptedOut: boolean;
  cooldownDays: number;
  /** Check Evolution numbers against WhatsApp (slower; the preview does it). */
  checkWhatsapp: boolean;
}

export interface ResolvedRecipient {
  whatsappConfigId: string;
  phone: string;
  name: string | null;
  source: "CONTACT" | "PASTED";
  profileId: string | null;
  conversationId: string | null;
  skipReason: CampaignSkipReason | null;
  /** Official numbers: outside the 24h window → the template is used. */
  needsTemplate: boolean;
}

export interface ResolvedAudience {
  recipients: ResolvedRecipient[];
  /** Phones dropped from one list because another list also had them. */
  duplicatesMerged: number;
  invalidPasted: string[];
}

/**
 * Merges the per-number lists into one recipient each:
 *  - a phone in two lists goes to the number it last chatted with (else the
 *    first list that has it);
 *  - then the exclusions: opted out, messaged by a campaign within the
 *    cooldown, waiting in another active campaign, invalid, not on WhatsApp.
 * Excluded people are kept with a skipReason, so the result shows them.
 */
export async function resolveAudience(
  clinicId: string,
  lists: NumberList[],
  opts: AudienceOptions
): Promise<ResolvedAudience> {
  const configIds = lists.map((l) => l.whatsappConfigId);
  const configs = await prisma.whatsappConfig.findMany({
    where: { id: { in: configIds }, clinicId, provider: opts.provider, unlinkedAt: null },
    select: { id: true, evolutionInstanceName: true },
  });
  const usable = new Set(configs.map((c) => c.id));

  const allConvIds = [...new Set(lists.flatMap((l) => l.conversationIds))];
  const convs = allConvIds.length
    ? await prisma.conversation.findMany({
        where: { id: { in: allConvIds }, clinicId },
        select: {
          id: true,
          whatsappPhone: true,
          whatsappName: true,
          userId: true,
          user: { select: { fullName: true } },
        },
      })
    : [];
  const convById = new Map(convs.map((c) => [c.id, c]));

  // Last number each conversation wrote to (overlap tie-break).
  const lastIn = allConvIds.length
    ? await prisma.$queryRaw<{ conversationId: string; whatsappConfigId: string }[]>`
        SELECT DISTINCT ON (m."conversationId") m."conversationId"::text AS "conversationId",
               m."whatsappConfigId"::text AS "whatsappConfigId"
          FROM "messages" m
         WHERE m."conversationId" IN (${Prisma.join(allConvIds.map((id) => Prisma.sql`${id}::uuid`))})
           AND m."senderType" = 'USER' AND m."whatsappConfigId" IS NOT NULL
         ORDER BY m."conversationId", m."createdAt" DESC`
    : [];
  const lastConfig = new Map(lastIn.map((r) => [r.conversationId, r.whatsappConfigId]));

  type Candidate = Omit<ResolvedRecipient, "skipReason" | "needsTemplate">;
  const byPhone = new Map<string, Candidate>();
  let duplicatesMerged = 0;
  const invalidPasted: string[] = [];

  const offer = (c: Candidate, preferIfLastChat: boolean) => {
    const existing = byPhone.get(c.phone);
    if (!existing) {
      byPhone.set(c.phone, c);
      return;
    }
    duplicatesMerged++;
    // Keep the contact entry (it has a conversation) and the number it last chatted on.
    if (preferIfLastChat || (existing.source === "PASTED" && c.source === "CONTACT")) {
      byPhone.set(c.phone, { ...c, name: c.name ?? existing.name });
    }
  };

  for (const list of lists) {
    if (!usable.has(list.whatsappConfigId)) continue;
    for (const convId of list.conversationIds) {
      const conv = convById.get(convId);
      const phone = conv?.whatsappPhone?.replace(/\D/g, "");
      if (!conv || !phone) continue;
      offer(
        {
          whatsappConfigId: list.whatsappConfigId,
          phone,
          name: conv.user?.fullName ?? conv.whatsappName ?? null,
          source: "CONTACT",
          profileId: conv.userId,
          conversationId: conv.id,
        },
        lastConfig.get(conv.id) === list.whatsappConfigId
      );
    }
    for (const raw of list.pastedPhones) {
      const phone = raw.replace(/\D/g, "");
      if (!isValidPhone(phone)) {
        invalidPasted.push(raw);
        continue;
      }
      offer(
        {
          whatsappConfigId: list.whatsappConfigId,
          phone,
          name: null,
          source: "PASTED",
          profileId: null,
          conversationId: null,
        },
        false
      );
    }
  }

  // Pasted phones that are already contacts: link them to their conversation.
  const pastedOnly = [...byPhone.values()].filter((c) => c.source === "PASTED").map((c) => c.phone);
  if (pastedOnly.length) {
    const known = await prisma.conversation.findMany({
      where: { clinicId, whatsappPhone: { in: pastedOnly } },
      select: {
        id: true,
        whatsappPhone: true,
        whatsappName: true,
        userId: true,
        user: { select: { fullName: true } },
      },
    });
    for (const k of known) {
      const c = byPhone.get(k.whatsappPhone!);
      if (c) {
        c.conversationId = k.id;
        c.profileId = k.userId;
        c.name = k.user?.fullName ?? k.whatsappName ?? null;
      }
    }
  }

  const phones = [...byPhone.keys()];
  const [optedOut, recent, busy] = await Promise.all([
    opts.includeOptedOut ? Promise.resolve(new Set<string>()) : optedOutPhones(clinicId, phones),
    recentlyMessaged(clinicId, phones, opts.cooldownDays),
    inActiveCampaign(clinicId, phones),
  ]);

  // Not on WhatsApp (Evolution only — Meta tells us at send time, 131026).
  const notOnWhatsapp = new Set<string>();
  if (opts.checkWhatsapp && opts.provider === WhatsappProvider.EVOLUTION) {
    const toCheck = [...byPhone.values()].filter((c) => c.source === "PASTED");
    const byConfig = new Map<string, string[]>();
    for (const c of toCheck)
      byConfig.set(c.whatsappConfigId, [...(byConfig.get(c.whatsappConfigId) ?? []), c.phone]);
    for (const [configId, list] of byConfig) {
      const instance = configs.find((c) => c.id === configId)?.evolutionInstanceName;
      if (!instance) continue;
      for (let i = 0; i < list.length; i += 50) {
        try {
          const res = await evolution.checkWhatsappNumbers(instance, list.slice(i, i + 50));
          for (const [p, exists] of res) if (!exists) notOnWhatsapp.add(p);
        } catch (err) {
          console.error("[campaigns] whatsappNumbers check failed:", err);
        }
      }
    }
  }

  // Official numbers: who is inside the 24h window on their number.
  const windowOpen = new Set<string>();
  if (opts.provider === WhatsappProvider.META_CLOUD) {
    const convIds = [...byPhone.values()]
      .map((c) => c.conversationId)
      .filter((x): x is string => !!x);
    if (convIds.length) {
      const rows = await prisma.message.findMany({
        where: {
          conversationId: { in: convIds },
          senderType: "USER",
          createdAt: { gt: new Date(Date.now() - 24 * 3600_000) },
        },
        select: { conversationId: true, whatsappConfigId: true },
        distinct: ["conversationId", "whatsappConfigId"],
      });
      for (const r of rows) windowOpen.add(`${r.conversationId}:${r.whatsappConfigId}`);
    }
  }

  const recipients: ResolvedRecipient[] = [...byPhone.values()].map((c) => ({
    ...c,
    skipReason: optedOut.has(c.phone)
      ? CampaignSkipReason.OPTED_OUT
      : busy.has(c.phone)
        ? CampaignSkipReason.OTHER_CAMPAIGN
        : recent.has(c.phone)
          ? CampaignSkipReason.RECENT
          : notOnWhatsapp.has(c.phone)
            ? CampaignSkipReason.NOT_ON_WHATSAPP
            : null,
    needsTemplate:
      opts.provider === WhatsappProvider.META_CLOUD &&
      !(c.conversationId && windowOpen.has(`${c.conversationId}:${c.whatsappConfigId}`)),
  }));
  // Invalid pasted entries have no phone to key a recipient on: reported, not stored.
  return { recipients, duplicatesMerged, invalidPasted };
}

/** Phones a campaign messaged within the last `days` days. */
async function recentlyMessaged(
  clinicId: string,
  phones: string[],
  days: number
): Promise<Set<string>> {
  if (days <= 0 || phones.length === 0) return new Set();
  const rows = await prisma.campaignRecipient.findMany({
    where: {
      clinicId,
      phone: { in: phones },
      sentAt: { gte: new Date(Date.now() - days * 86400_000) },
    },
    select: { phone: true },
    distinct: ["phone"],
  });
  return new Set(rows.map((r) => r.phone));
}

/** Phones still waiting to be messaged by another campaign. */
async function inActiveCampaign(clinicId: string, phones: string[]): Promise<Set<string>> {
  if (phones.length === 0) return new Set();
  const rows = await prisma.campaignRecipient.findMany({
    where: {
      clinicId,
      phone: { in: phones },
      status: { in: [RS.PENDING, RS.PAUSED] },
      campaign: { status: { in: [CS.SCHEDULED, CS.RUNNING, CS.PAUSED] } },
    },
    select: { phone: true },
    distinct: ["phone"],
  });
  return new Set(rows.map((r) => r.phone));
}

/** A patient's home branch for the patient page: the manual pick, else the
 *  branch of most completed visits. */
export async function getHomeBranch(
  clinicId: string,
  profileId: string
): Promise<{ branchId: string | null; manual: boolean; computedBranchId: string | null }> {
  const [member, top] = await Promise.all([
    prisma.clinicMember.findUnique({
      where: { userId_clinicId: { userId: profileId, clinicId } },
      select: { homeBranchId: true, homeBranchManual: true },
    }),
    prisma.appointment.groupBy({
      by: ["branchId"],
      where: { clinicId, patientId: profileId, status: "COMPLETED", branchId: { not: null } },
      _count: { _all: true },
      _max: { completedAt: true },
    }),
  ]);
  top.sort(
    (a, b) =>
      b._count._all - a._count._all ||
      (b._max.completedAt?.getTime() ?? 0) - (a._max.completedAt?.getTime() ?? 0)
  );
  const computedBranchId = top[0]?.branchId ?? null;
  const manual = !!member?.homeBranchManual;
  return {
    branchId: manual ? (member?.homeBranchId ?? null) : computedBranchId,
    manual,
    computedBranchId,
  };
}
