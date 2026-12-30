/**
 * Campaigns (bulk WhatsApp messages) — client-safe constants and pure helpers
 * shared by the dashboard and the server. See docs/bulk-messages.md.
 */

import type {
  CampaignNumberStatus,
  CampaignPauseReason,
  CampaignRecipientStatus,
  CampaignSkipReason,
  CampaignStatus,
} from "@prisma/client";

/** The line appended to campaign texts when `appendOptOutLine` is on. */
export const OPT_OUT_LINE = "للإيقاف أرسل: إيقاف";

/**
 * Replies that opt a contact out of campaigns. Always: «إيقاف» / «stop».
 * «إلغاء» also means "cancel" (an appointment), so it only counts when the
 * contact is answering a campaign message (the last message we sent them).
 */
export const OPT_OUT_KEYWORDS = ["ايقاف", "stop", "unsubscribe"];
export const OPT_OUT_KEYWORDS_AFTER_CAMPAIGN = ["الغاء"];

/** Normalizes a reply for keyword matching: trims, lowercases, folds أ/إ/آ → ا,
 *  drops tatweel, punctuation and emoji. */
export function normalizeKeyword(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ـ/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

/** Pacing defaults (docs/bulk-messages.md §7.1). */
export const CAMPAIGN_DEFAULTS = {
  gapMinSec: 30,
  gapMaxSec: 90,
  dailyCap: 200,
  hoursEnabled: true,
  hoursStart: "10:00",
  hoursEnd: "21:00",
  cooldownDays: 3,
  attributionDays: 7,
  appendOptOutLine: true,
  includeOptedOut: false,
} as const;

/** Temporary-error retry delays (minutes) — 3 retries, then FAILED. */
export const RETRY_DELAYS_MIN = [1, 5, 15];
/** Meta 131049 (per-person marketing limit): one retry after this. */
export const MARKETING_LIMIT_RETRY_HOURS = 24;
/** Failures in a row that pause a number. */
export const MAX_CONSECUTIVE_FAILURES = 5;
/** How often the API's `sweep-campaigns` job ticks the sender (seconds). */
export const SENDER_TICK_SEC = 10;

/** "HH:MM" → minutes after midnight (null when malformed). */
export function hhmmToMinutes(v: string | null | undefined): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(v ?? "");
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** Length of the daily sending window in seconds (24 h when hours are off). */
export function windowSeconds(p: {
  hoursEnabled: boolean;
  hoursStart?: string | null;
  hoursEnd?: string | null;
}): number {
  if (!p.hoursEnabled) return 24 * 3600;
  const s = hhmmToMinutes(p.hoursStart);
  const e = hhmmToMinutes(p.hoursEnd);
  if (s === null || e === null || e === s) return 0;
  const mins = e > s ? e - s : 24 * 60 - s + e;
  return mins * 60;
}

/**
 * What the pacing settings allow per number per day: the window divided by
 * the shortest gap (the tick can only lengthen gaps). And how long a day's cap
 * takes at the average gap.
 */
export function pacingCheck(p: {
  gapMinSec: number;
  gapMaxSec: number;
  dailyCap: number;
  hoursEnabled: boolean;
  hoursStart?: string | null;
  hoursEnd?: string | null;
}): { maxPerDay: number; capReachable: boolean; capSeconds: number } {
  const win = windowSeconds(p);
  const minGap = Math.max(1, p.gapMinSec);
  const avgGap = Math.max(minGap, (p.gapMinSec + p.gapMaxSec) / 2);
  const maxPerDay = Math.floor(win / minGap);
  return {
    maxPerDay,
    capReachable: p.dailyCap <= maxPerDay,
    capSeconds: Math.round(Math.min(p.dailyCap, Math.floor(win / avgGap)) * avgGap),
  };
}

/** Rough time to send `remaining` messages from one number, in seconds. */
export function estimateSeconds(
  remaining: number,
  p: {
    gapMinSec: number;
    gapMaxSec: number;
    dailyCap: number;
    hoursEnabled: boolean;
    hoursStart?: string | null;
    hoursEnd?: string | null;
  },
  /** Official numbers: Meta's unique-people-per-24h limit, when known. */
  metaDailyLimit?: number | null
): number {
  if (remaining <= 0) return 0;
  const avgGap = Math.max(1, (p.gapMinSec + p.gapMaxSec) / 2) + SENDER_TICK_SEC / 2;
  const win = windowSeconds(p) || 24 * 3600;
  const perDay = Math.max(
    1,
    Math.min(p.dailyCap, Math.floor(win / avgGap), metaDailyLimit ?? Number.POSITIVE_INFINITY)
  );
  const fullDays = Math.floor((remaining - 1) / perDay);
  const lastDay = remaining - fullDays * perDay;
  return fullDays * 24 * 3600 + Math.round(lastDay * avgGap);
}

/** "2 يوم 4 س" / "3 س 20 د" / "12 د". */
export function formatDuration(seconds: number): string {
  if (seconds <= 0) return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.max(1, Math.round((seconds % 3600) / 60));
  if (d > 0) return h > 0 ? `${d} يوم ${h} س` : `${d} يوم`;
  if (h > 0) return `${h} س ${m} د`;
  return `${m} د`;
}

export const CAMPAIGN_STATUS_LABEL: Record<CampaignStatus, string> = {
  DRAFT: "مسودة",
  SCHEDULED: "مجدولة",
  RUNNING: "قيد الإرسال",
  PAUSED: "متوقفة",
  FINISHED: "انتهت",
  CANCELLED: "ملغاة",
};

export const NUMBER_STATUS_LABEL: Record<CampaignNumberStatus, string> = {
  WAITING: "ينتظر دوره",
  SENDING: "يرسل",
  PAUSED: "متوقف",
  DONE: "انتهى",
  CANCELLED: "ملغى",
};

export const PAUSE_REASON_LABEL: Record<CampaignPauseReason, string> = {
  DISCONNECTED: "انقطع اتصال الرقم",
  FAILURES: "أخطاء متتالية",
  UNITS_OUT: "نفاد الوحدات",
  TEMPLATE_PAUSED: "أوقفت Meta القالب",
};

export const RECIPIENT_STATUS_LABEL: Record<CampaignRecipientStatus, string> = {
  PENDING: "في الانتظار",
  SENT: "أُرسلت",
  DELIVERED: "وصلت",
  READ: "قُرئت",
  FAILED: "فشلت",
  SKIPPED: "تم تخطيه",
  PAUSED: "متوقف",
  CANCELLED: "ملغى",
};

export const SKIP_REASON_LABEL: Record<CampaignSkipReason, string> = {
  OPTED_OUT: "طلب الإيقاف",
  RECENT: "استلم حملة مؤخراً",
  OTHER_CAMPAIGN: "في حملة أخرى",
  NOT_ON_WHATSAPP: "ليس على واتساب",
  INVALID: "رقم غير صالح",
  HIDDEN_NUMBER: "رقم مخفي لا يصله هذا الرقم",
};

// ─── Addresses ───────────────────────────────────────────────────────────────
// A campaign reaches a person by their wa_id digits, or — when WhatsApp hides
// the number — by the chat's id: an Evolution "…@lid" or a Meta BSUID. The
// inbox replies to those ids the same way (lib/whatsapp/transport.ts).

export type AddressKind = "PHONE" | "LID" | "BSUID";

export function addressKind(address: string): AddressKind {
  if (/^\d+$/.test(address)) return "PHONE";
  return address.endsWith("@lid") ? "LID" : "BSUID";
}

/** A conversation's address: its phone, else its hidden-number chat id. */
export function contactAddress(
  phone: string | null | undefined,
  userId: string | null | undefined
): string | null {
  const digits = phone?.replace(/\D/g, "");
  if (digits) return digits;
  return userId?.trim() || null;
}

/**
 * A usable display name. A hidden-number chat often carries its own id digits
 * as the "name" (WhatsApp sent no profile name) — that is not a name.
 */
export function contactName(
  name: string | null | undefined,
  userId: string | null | undefined
): string | null {
  const n = name?.trim();
  if (!n) return null;
  if (userId && n === userId.split("@")[0]) return null;
  return n;
}

/** Whether a sender of this kind can reach the address. */
export function addressFits(address: string, provider: "EVOLUTION" | "META_CLOUD"): boolean {
  const kind = addressKind(address);
  return (
    kind === "PHONE" || (kind === "LID" ? provider === "EVOLUTION" : provider === "META_CLOUD")
  );
}

/** What the transport's `to` takes. */
export function addressRecipient(address: string): { phone: string | null; userId: string | null } {
  return addressKind(address) === "PHONE"
    ? { phone: address, userId: null }
    : { phone: null, userId: address };
}

/** How the dashboard shows an address. */
export function formatAddress(address: string): string {
  return addressKind(address) === "PHONE" ? `+${address}` : "رقم مخفي";
}

/** The text a recipient gets: the chosen version, plus the opt-out line. */
export function composeCampaignText(text: string, appendOptOutLine: boolean): string {
  const body = text.trim();
  return appendOptOutLine ? `${body}\n\n${OPT_OUT_LINE}` : body;
}
