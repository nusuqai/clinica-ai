/**
 * Clinic wall-clock helpers for campaign sending hours and daily caps. A clinic
 * sets "10:00–21:00" in its own timezone (Clinic.timezone); these turn that into
 * instants. Overnight windows ("20:00–02:00") work too.
 */

import { hhmmToMinutes } from "./shared";

interface LocalParts {
  y: number;
  m: number; // 1-12
  d: number;
  minutes: number; // minutes after local midnight
}

function localParts(date: Date, timeZone: string): LocalParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return {
    y: get("year"),
    m: get("month"),
    d: get("day"),
    minutes: get("hour") * 60 + get("minute"),
  };
}

/** The instant of local `y-m-d` + `minutes` in `timeZone`. */
function zonedInstant(y: number, m: number, d: number, minutes: number, timeZone: string): Date {
  const guess = Date.UTC(y, m - 1, d, Math.floor(minutes / 60), minutes % 60);
  // Offset of the zone at that moment (local - UTC), applied twice for DST edges.
  let ts = guess;
  for (let i = 0; i < 2; i++) {
    const p = localParts(new Date(ts), timeZone);
    const asUtc = Date.UTC(p.y, p.m - 1, p.d, Math.floor(p.minutes / 60), p.minutes % 60);
    ts = guess - (asUtc - ts);
  }
  return new Date(ts);
}

function addDays(p: LocalParts, days: number): LocalParts {
  const dt = new Date(Date.UTC(p.y, p.m - 1, p.d + days));
  return {
    y: dt.getUTCFullYear(),
    m: dt.getUTCMonth() + 1,
    d: dt.getUTCDate(),
    minutes: p.minutes,
  };
}

export interface SendingHours {
  hoursEnabled: boolean;
  hoursStart?: string | null;
  hoursEnd?: string | null;
}

/**
 * Where `now` falls: inside the sending window or not, when the current
 * window (= the "day" a daily cap counts) started, and when the next one starts.
 */
export function sendingWindow(
  now: Date,
  timeZone: string,
  hours: SendingHours
): { open: boolean; windowStart: Date; nextWindowStart: Date } {
  const local = localParts(now, timeZone);
  const today = (minutes: number, days = 0) => {
    const p = addDays(local, days);
    return zonedInstant(p.y, p.m, p.d, minutes, timeZone);
  };

  const start = hours.hoursEnabled ? hhmmToMinutes(hours.hoursStart) : null;
  const end = hours.hoursEnabled ? hhmmToMinutes(hours.hoursEnd) : null;
  if (start === null || end === null || start === end) {
    // No hours: the window is the local calendar day.
    return { open: true, windowStart: today(0), nextWindowStart: today(0, 1) };
  }

  const n = local.minutes;
  if (start < end) {
    if (n >= start && n < end) {
      return { open: true, windowStart: today(start), nextWindowStart: today(start, 1) };
    }
    const next = n < start ? today(start) : today(start, 1);
    return {
      open: false,
      windowStart: n < start ? today(start, -1) : today(start),
      nextWindowStart: next,
    };
  }
  // Overnight window, e.g. 20:00–02:00.
  if (n >= start)
    return { open: true, windowStart: today(start), nextWindowStart: today(start, 1) };
  if (n < end) return { open: true, windowStart: today(start, -1), nextWindowStart: today(start) };
  return { open: false, windowStart: today(start, -1), nextWindowStart: today(start) };
}
