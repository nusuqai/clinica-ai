import "#server-only";
import { AiUnitLedgerType, AiUsageKind, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { zonedDayStartUtc } from "../../lib/appointment-timing";
import { addDays } from "../../lib/exports/filters";
import { PLATFORM_TIME_ZONE, type AiRange } from "../../lib/platform/ai-range";

// Platform-only AI consumption analytics over ai_usage_logs, for any calendar
// window — the whole platform, or one clinic (clinicId). Units AND dollars:
// what clinics were charged (units, one per AI reply) next to what serving them
// really cost us (raw provider USD, from the rates snapshotted on each row).
//
// Vocabulary used throughout:
//   - unit          — one AI reply (REPLY or STAFF_REPLY). Nothing else costs one.
//   - conversation  — a chat session (ChatSession, a ~30-minute window) in which
//                     the AI answered a patient at least once. Same definition
//                     as the clinic's own usage report, so the numbers agree.
//   - cost          — every kind of call, so voice / images / memory are in it.
//
// Money is cast to float8 in SQL: display only. The money-mutation path in
// aiCredit.ts never reads these.

export const AI_KIND_META: Record<AiUsageKind, { label: string; hint: string }> = {
  [AiUsageKind.REPLY]: { label: "ردود المساعد", hint: "رد على مريض — بسعر العيادة" },
  [AiUsageKind.STAFF_REPLY]: { label: "مساعد الفريق", hint: "رد على موظف بالعيادة — بسعر العيادة" },
  [AiUsageKind.EXTRACTION]: { label: "قراءة الصور", hint: "وصف الصورة مرة واحدة — بلا وحدات" },
  [AiUsageKind.TRANSCRIPTION]: { label: "تفريغ الصوت", hint: "تحويل رسالة صوتية لنص — بلا وحدات" },
  [AiUsageKind.TTS]: { label: "الردود الصوتية", hint: "تحويل الرد إلى صوت — بلا وحدات" },
  [AiUsageKind.MEMORY]: { label: "تلخيص المحادثات", hint: "ذاكرة المريض الطويلة — بلا وحدات" },
  [AiUsageKind.CAMPAIGN]: { label: "رسائل الحملات", hint: "رسالة حملة واتساب — بسعر العيادة" },
};

export interface AiKindRow {
  kind: AiUsageKind;
  label: string;
  hint: string;
  calls: number;
  units: number;
  usd: number;
  /** 0–1 share of the window's total USD. */
  share: number;
  /** Uncached input tokens. */
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  audioSeconds: number;
}

export interface AiDayPoint {
  /** "YYYY-MM-DD", platform clock. */
  day: string;
  units: number;
  usd: number;
}

export interface AiClinicRow {
  clinicId: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
  aiEnabled: boolean;
  /** Current balance — not windowed. */
  unitBalance: number;
  lowUnitsThreshold: number;
  lowUnits: boolean;
  outOfUnits: boolean;
  /** In the window. */
  units: number;
  usd: number;
  conversations: number;
  usdPerUnit: number | null;
  /** Days the balance lasts at the window's burn rate; null if nothing spent. */
  runwayDays: number | null;
}

export interface AiAnalytics {
  range: AiRange;
  clinicId: string | null;
  units: {
    /** Spent in the window (= AI replies). */
    consumed: number;
    /** Granted by top-ups in the window. */
    granted: number;
    /** Net manual adjustments in the window (±). */
    adjusted: number;
    /** Current balance, now — not windowed. */
    balance: number;
    avgPerDay: number;
    runwayDays: number | null;
  };
  replies: { patient: number; staff: number };
  cost: {
    usd: number;
    /** Total USD ÷ units: what one unit really cost us, voice and images included. */
    usdPerUnit: number | null;
  };
  conversations: {
    /** Patient chat sessions the AI answered in. */
    count: number;
    /** Distinct patients' threads behind those sessions. */
    threads: number;
    avgUnits: number | null;
    /** Reply tokens (input + output) per conversation. */
    avgTokens: number | null;
    /** All patient-side USD (replies, voice, images, memory) per conversation. */
    avgUsd: number | null;
  };
  tokens: {
    input: number;
    cached: number;
    output: number;
    /** Share of prompt tokens served from the provider's cache. */
    cacheHitRate: number | null;
    inputUsd: number;
    cachedUsd: number;
    outputUsd: number;
  };
  handoffs: {
    /** Escalations to the clinic team opened in the window. */
    count: number;
    /** Per AI conversation. */
    rate: number | null;
  };
  byKind: AiKindRow[];
  byDay: AiDayPoint[];
  /** Clinic scope only: replies per AI employee. */
  byAgent: { name: string; units: number; usd: number }[];
  /** Platform scope only: every clinic, unsorted. */
  clinics: AiClinicRow[];
}

interface KindSqlRow {
  kind: AiUsageKind;
  calls: number;
  units: number;
  usd: number;
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  audioSeconds: number;
  inputUsd: number;
  cachedUsd: number;
  outputUsd: number;
}

interface ConversationSqlRow {
  sessions: number;
  threads: number;
  replyTokens: number;
  sessionUsd: number;
}

export async function getAiAnalytics(range: AiRange, clinicId?: string): Promise<AiAnalytics> {
  const since = zonedDayStartUtc(range.from, PLATFORM_TIME_ZONE);
  const until = zonedDayStartUtc(addDays(range.to, 1), PLATFORM_TIME_ZONE);
  const scoped = clinicId ? Prisma.sql`AND u."clinicId" = ${clinicId}::uuid` : Prisma.empty;
  const window = Prisma.sql`u."createdAt" >= ${since} AND u."createdAt" < ${until}`;

  const [kindRows, dayRows, convRows, ledger, handoffs, balance, agentRows, clinicRows] =
    await Promise.all([
      // Per kind: calls, units, USD, tokens, and each row's input / cached /
      // output USD recomputed from its snapshotted rates (promptTokens includes
      // the cached share, so it is subtracted for the uncached part).
      prisma.$queryRaw<KindSqlRow[]>`
        SELECT u."kind",
               COUNT(*)::int AS calls,
               COALESCE(SUM(u."unitsCharged"), 0)::float8 AS units,
               COALESCE(SUM(u."rawCost"), 0)::float8 AS usd,
               COALESCE(SUM(COALESCE(u."promptTokens", 0) - COALESCE(u."cachedInputTokens", 0)), 0)::float8 AS "inputTokens",
               COALESCE(SUM(u."cachedInputTokens"), 0)::float8 AS "cachedTokens",
               COALESCE(SUM(u."completionTokens"), 0)::float8 AS "outputTokens",
               COALESCE(SUM(u."audioSeconds"), 0)::float8 AS "audioSeconds",
               -- Uncached input; cache writes (gpt-6+) are part of it but billed at
               -- their own snapshotted rate.
               COALESCE(SUM((COALESCE(u."promptTokens", 0) - COALESCE(u."cachedInputTokens", 0)
                             - COALESCE(u."cacheWriteTokens", 0)) * u."inputRatePerM"
                            + COALESCE(u."cacheWriteTokens", 0)
                              * COALESCE(u."cacheWriteRatePerM", u."inputRatePerM")), 0)::float8
                 / 1000000 AS "inputUsd",
               COALESCE(SUM(COALESCE(u."cachedInputTokens", 0)
                            * COALESCE(u."cachedInputRatePerM", 0)), 0)::float8 / 1000000 AS "cachedUsd",
               COALESCE(SUM(COALESCE(u."completionTokens", 0) * u."outputRatePerM"), 0)::float8
                 / 1000000 AS "outputUsd"
        FROM "ai_usage_logs" u
        WHERE ${window} ${scoped}
        GROUP BY u."kind"`,
      prisma.$queryRaw<{ day: string; units: number; usd: number }[]>`
        SELECT to_char(date_trunc('day', (u."createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${PLATFORM_TIME_ZONE}),
                       'YYYY-MM-DD') AS day,
               COALESCE(SUM(u."unitsCharged"), 0)::float8 AS units,
               COALESCE(SUM(u."rawCost"), 0)::float8 AS usd
        FROM "ai_usage_logs" u
        WHERE ${window} ${scoped}
        GROUP BY 1`,
      // Patient conversations: sessions with at least one patient REPLY. Their
      // USD includes everything else billed on the session (voice, images,
      // memory) — the full cost of serving a chat. Staff-assistant sessions are
      // left out: they are the clinic's team, not its patients.
      prisma.$queryRaw<ConversationSqlRow[]>`
        SELECT COUNT(DISTINCT u."sessionId") FILTER (WHERE u."kind" = 'REPLY')::int AS sessions,
               COUNT(DISTINCT s."conversationId") FILTER (WHERE u."kind" = 'REPLY')::int AS threads,
               COALESCE(SUM(COALESCE(u."promptTokens", 0) + COALESCE(u."completionTokens", 0))
                        FILTER (WHERE u."kind" = 'REPLY'), 0)::float8 AS "replyTokens",
               COALESCE(SUM(u."rawCost") FILTER (WHERE u."kind" <> 'STAFF_REPLY'
                        AND u."sessionId" IS NOT NULL), 0)::float8 AS "sessionUsd"
        FROM "ai_usage_logs" u
        LEFT JOIN "chat_sessions" s ON s."id" = u."sessionId"
        WHERE ${window} ${scoped}`,
      prisma.aiUnitLedger.groupBy({
        by: ["type"],
        where: {
          ...(clinicId && { clinicId }),
          type: { in: [AiUnitLedgerType.TOPUP, AiUnitLedgerType.ADJUSTMENT] },
          createdAt: { gte: since, lt: until },
        },
        _sum: { amount: true },
      }),
      prisma.escalation.count({
        where: { ...(clinicId && { clinicId }), createdAt: { gte: since, lt: until } },
      }),
      prisma.clinicAiCredit.aggregate({
        where: clinicId ? { clinicId } : {},
        _sum: { unitBalance: true },
      }),
      clinicId
        ? prisma.$queryRaw<{ name: string; units: number; usd: number }[]>`
            SELECT a."name" AS name,
                   COALESCE(SUM(u."unitsCharged"), 0)::float8 AS units,
                   COALESCE(SUM(u."rawCost"), 0)::float8 AS usd
            FROM "ai_usage_logs" u
            JOIN "ai_agents" a ON a."id" = u."aiAgentId"
            WHERE ${window} ${scoped}
            GROUP BY a."id", a."name"
            ORDER BY units DESC`
        : Promise.resolve([]),
      clinicId ? Promise.resolve(null) : clinicsInWindow(since, until),
    ]);

  // ─── Totals ────────────────────────────────────────────────────────────────
  const sum = (pick: (r: KindSqlRow) => number) => kindRows.reduce((s, r) => s + pick(r), 0);
  const usd = sum((r) => r.usd);
  const consumed = sum((r) => r.units);
  const replyRow = (k: AiUsageKind) => kindRows.find((r) => r.kind === k);
  const conv = convRows[0] ?? { sessions: 0, threads: 0, replyTokens: 0, sessionUsd: 0 };
  const balanceNow = balance._sum.unitBalance?.toNumber() ?? 0;
  const avgPerDay = consumed / range.days;
  const ledgerSum = (t: AiUnitLedgerType) =>
    ledger.find((l) => l.type === t)?._sum.amount?.toNumber() ?? 0;

  const tokenRows = kindRows.filter((r) => r.inputTokens + r.cachedTokens + r.outputTokens > 0);
  const input = tokenRows.reduce((s, r) => s + r.inputTokens, 0);
  const cached = tokenRows.reduce((s, r) => s + r.cachedTokens, 0);

  // ─── By day (every day in the window, zero-filled) ─────────────────────────
  const dayMap = new Map(dayRows.map((d) => [d.day, d]));
  const byDay: AiDayPoint[] = [];
  for (let d = range.from; d <= range.to; d = addDays(d, 1)) {
    const row = dayMap.get(d);
    byDay.push({ day: d, units: row?.units ?? 0, usd: row?.usd ?? 0 });
  }

  return {
    range,
    clinicId: clinicId ?? null,
    units: {
      consumed,
      granted: ledgerSum(AiUnitLedgerType.TOPUP),
      adjusted: ledgerSum(AiUnitLedgerType.ADJUSTMENT),
      balance: balanceNow,
      avgPerDay,
      runwayDays: avgPerDay > 0 ? balanceNow / avgPerDay : null,
    },
    replies: {
      patient: replyRow(AiUsageKind.REPLY)?.calls ?? 0,
      staff: replyRow(AiUsageKind.STAFF_REPLY)?.calls ?? 0,
    },
    cost: { usd, usdPerUnit: consumed > 0 ? usd / consumed : null },
    conversations: {
      count: conv.sessions,
      threads: conv.threads,
      avgUnits:
        conv.sessions > 0 ? (replyRow(AiUsageKind.REPLY)?.units ?? 0) / conv.sessions : null,
      avgTokens: conv.sessions > 0 ? conv.replyTokens / conv.sessions : null,
      avgUsd: conv.sessions > 0 ? conv.sessionUsd / conv.sessions : null,
    },
    tokens: {
      input,
      cached,
      output: tokenRows.reduce((s, r) => s + r.outputTokens, 0),
      cacheHitRate: input + cached > 0 ? cached / (input + cached) : null,
      inputUsd: sum((r) => r.inputUsd),
      cachedUsd: sum((r) => r.cachedUsd),
      outputUsd: sum((r) => r.outputUsd),
    },
    handoffs: {
      count: handoffs,
      rate: conv.sessions > 0 ? handoffs / conv.sessions : null,
    },
    byKind: kindRows
      .map((r) => ({
        kind: r.kind,
        label: AI_KIND_META[r.kind]?.label ?? r.kind,
        hint: AI_KIND_META[r.kind]?.hint ?? "",
        calls: r.calls,
        units: r.units,
        usd: r.usd,
        share: usd > 0 ? r.usd / usd : 0,
        inputTokens: r.inputTokens,
        cachedTokens: r.cachedTokens,
        outputTokens: r.outputTokens,
        audioSeconds: r.audioSeconds,
      }))
      .sort((a, b) => b.usd - a.usd || b.calls - a.calls),
    byDay,
    byAgent: agentRows,
    clinics: (clinicRows ?? []).map((c) => {
      const perDay = c.units / range.days;
      return { ...c, runwayDays: perDay > 0 ? c.unitBalance / perDay : null };
    }),
  };
}

/** Every clinic with its current meter and its window usage. */
async function clinicsInWindow(since: Date, until: Date) {
  const [clinics, usage] = await Promise.all([
    prisma.clinic.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        isActive: true,
        aiCredit: { select: { aiEnabled: true, unitBalance: true, lowUnitsThreshold: true } },
      },
    }),
    prisma.$queryRaw<{ clinicId: string; units: number; usd: number; conversations: number }[]>`
      SELECT u."clinicId",
             COALESCE(SUM(u."unitsCharged"), 0)::float8 AS units,
             COALESCE(SUM(u."rawCost"), 0)::float8 AS usd,
             COUNT(DISTINCT u."sessionId") FILTER (WHERE u."kind" = 'REPLY')::int AS conversations
      FROM "ai_usage_logs" u
      WHERE u."createdAt" >= ${since} AND u."createdAt" < ${until}
      GROUP BY u."clinicId"`,
  ]);
  const byClinic = new Map(usage.map((u) => [u.clinicId, u]));

  return clinics.map((c) => {
    const u = byClinic.get(c.id);
    const unitBalance = c.aiCredit?.unitBalance.toNumber() ?? 0;
    const lowUnitsThreshold = c.aiCredit?.lowUnitsThreshold ?? 50;
    const units = u?.units ?? 0;
    const usd = u?.usd ?? 0;
    return {
      clinicId: c.id,
      name: c.name,
      slug: c.slug,
      logoUrl: c.logoUrl,
      isActive: c.isActive,
      aiEnabled: c.aiCredit?.aiEnabled ?? true,
      unitBalance,
      lowUnitsThreshold,
      lowUnits: unitBalance > 0 && unitBalance <= lowUnitsThreshold,
      outOfUnits: unitBalance <= 0,
      units,
      usd,
      conversations: u?.conversations ?? 0,
      usdPerUnit: units > 0 ? usd / units : null,
    };
  });
}
