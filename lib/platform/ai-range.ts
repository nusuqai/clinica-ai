import { todayInZone } from "@/lib/offers";
import { addDays, daysBetween } from "@/lib/exports/filters";

// The date window the platform AI-consumption views report on. Lives in the
// URL (?range=7d, or ?range=custom&from=…&to=…) so a view can be shared and the
// server renders exactly what the picker shows. Days are calendar days on the
// platform's clock (Cairo), inclusive at both ends.

export const PLATFORM_TIME_ZONE = "Africa/Cairo";

export const RANGE_PRESETS = [
  { value: "today", label: "اليوم", days: 1 },
  { value: "7d", label: "٧ أيام", days: 7 },
  { value: "30d", label: "٣٠ يوماً", days: 30 },
  { value: "90d", label: "٩٠ يوماً", days: 90 },
] as const;

export type RangePreset = (typeof RANGE_PRESETS)[number]["value"] | "custom";

export interface AiRange {
  preset: RangePreset;
  /** First day, "YYYY-MM-DD". */
  from: string;
  /** Last day, "YYYY-MM-DD" (inclusive). */
  to: string;
  /** Calendar days in the window, both ends included. */
  days: number;
}

/** Custom ranges are capped so one request can't scan years of usage rows. */
const MAX_CUSTOM_DAYS = 366;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseAiRange(params: { range?: string; from?: string; to?: string }): AiRange {
  const today = todayInZone(PLATFORM_TIME_ZONE);

  if (params.range === "custom" && params.from && params.to) {
    const valid = DAY_RE.test(params.from) && DAY_RE.test(params.to);
    if (valid) {
      let [from, to] =
        params.from <= params.to ? [params.from, params.to] : [params.to, params.from];
      if (to > today) to = today;
      if (from > to) from = to;
      if (daysBetween(from, to) + 1 > MAX_CUSTOM_DAYS) from = addDays(to, -(MAX_CUSTOM_DAYS - 1));
      return { preset: "custom", from, to, days: daysBetween(from, to) + 1 };
    }
  }

  const preset = RANGE_PRESETS.find((p) => p.value === params.range) ?? RANGE_PRESETS[2];
  return {
    preset: preset.value,
    from: addDays(today, -(preset.days - 1)),
    to: today,
    days: preset.days,
  };
}

/** "١ – ٧ ديسمبر ٢٠٢٦"-style label for the window. */
export function formatAiRange(range: AiRange): string {
  const fmt = (d: string, withYear: boolean) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString("ar-EG", {
      day: "numeric",
      month: "long",
      ...(withYear && { year: "numeric" }),
      timeZone: "UTC",
    });
  if (range.from === range.to) return fmt(range.to, true);
  return `${fmt(range.from, range.from.slice(0, 4) !== range.to.slice(0, 4))} – ${fmt(range.to, true)}`;
}

/** Search params that reproduce `range` (merged into the current URL). */
export function aiRangeParams(
  range: Pick<AiRange, "preset" | "from" | "to">
): Record<string, string> {
  return range.preset === "custom"
    ? { range: "custom", from: range.from, to: range.to }
    : { range: range.preset };
}
