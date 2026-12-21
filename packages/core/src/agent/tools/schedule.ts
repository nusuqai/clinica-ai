import "#server-only";
import { z } from "zod";
import { DayOfWeek, type AvailabilityMode } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { modeTag } from "../../lib/availability/modes";
import { hhmmField, ymdField } from "./shared";

// Day / date / hour filters shared by the schedule tools (get_doctor_working_hours,
// get_doctor_availability, list_service_providers). The model used to answer
// "who does laser on Saturday after 5?" by calling get_doctor_working_hours
// once per doctor; these filters move that loop into one query here.

export const DAY_KEYS: DayOfWeek[] = [
  DayOfWeek.SUN,
  DayOfWeek.MON,
  DayOfWeek.TUE,
  DayOfWeek.WED,
  DayOfWeek.THU,
  DayOfWeek.FRI,
  DayOfWeek.SAT,
];

export const DAY_LABELS_AR: Record<DayOfWeek, string> = {
  SUN: "الأحد",
  MON: "الإثنين",
  TUE: "الثلاثاء",
  WED: "الأربعاء",
  THU: "الخميس",
  FRI: "الجمعة",
  SAT: "السبت",
};

/** The longest date range one call may cover. */
export const MAX_RANGE_DAYS = 14;

/** Zod fields for the day/time filters (spread into a tool's schema). */
export const dayFilterFields = {
  date: ymdField.describe("يوم محدد YYYY-MM-DD (مثل الغد)"),
  dateFrom: ymdField.describe("بداية فترة YYYY-MM-DD (حتى ١٤ يوماً)"),
  dateTo: ymdField.describe("نهاية الفترة YYYY-MM-DD"),
  days: z
    .array(z.enum(["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]))
    .nullable()
    .describe("أيام الأسبوع بدون تاريخ (مثل [\"SAT\"] لـ«يوم السبت»)"),
  timeFrom: hhmmField.describe("من الساعة HH:MM بنظام ٢٤ ساعة (مثل 17:00 لـ«بعد ٥ مساءً»)"),
  timeTo: hhmmField.describe("حتى الساعة HH:MM بنظام ٢٤ ساعة"),
};

export interface DayFilterInput {
  date?: string | null;
  dateFrom?: string | null;
  dateTo?: string | null;
  days?: DayOfWeek[] | null;
  timeFrom?: string | null;
  timeTo?: string | null;
}

export interface ResolvedDays {
  /** Concrete dates asked about (YYYY-MM-DD, ascending); null = weekdays only. */
  dates: string[] | null;
  /** Weekdays to keep; null = every day. */
  dows: Set<DayOfWeek> | null;
  timeFrom: string | null;
  timeTo: string | null;
  /** The range was longer than MAX_RANGE_DAYS and was cut. */
  truncated: boolean;
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
};
export const todayYmd = () => ymd(new Date());
export const dowOf = (s: string): DayOfWeek => DAY_KEYS[new Date(`${s}T00:00:00Z`).getUTCDay()];

/**
 * Turns the day filters into dates and weekdays. `defaultDays` fills in a
 * range from today when no day was given (firstAvailable); otherwise no day
 * filter = every weekday, no dates.
 */
export function resolveDays(
  input: DayFilterInput,
  opts?: { defaultDays?: number }
): ResolvedDays | { error: string } {
  const today = todayYmd();
  let dates: string[] | null = null;
  let truncated = false;
  if (input.date) {
    dates = [input.date];
  } else if (input.dateFrom || input.dateTo || opts?.defaultDays) {
    const from = input.dateFrom ?? (input.dateTo && input.dateTo < today ? input.dateTo : today);
    const to = input.dateTo ?? addDays(from, (opts?.defaultDays ?? 7) - 1);
    if (to < from) return { error: "dateTo قبل dateFrom" };
    dates = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      if (dates.length >= MAX_RANGE_DAYS) {
        truncated = true;
        break;
      }
      dates.push(d);
    }
  }
  const asked = input.days?.length ? new Set(input.days) : null;
  if (dates && asked) dates = dates.filter((d) => asked.has(dowOf(d)));
  const dows = dates ? new Set(dates.map(dowOf)) : asked;
  return {
    dates,
    dows,
    timeFrom: input.timeFrom ?? null,
    timeTo: input.timeTo ?? null,
    truncated,
  };
}

/** Whether a day filter (beyond "every day, any hour") was given. */
export function hasDayFilter(input: DayFilterInput): boolean {
  return !!(input.date || input.dateFrom || input.dateTo || input.days?.length || input.timeFrom || input.timeTo);
}

/** A "HH:MM"–"HH:MM" window overlaps the asked hours ("HH:MM" compares as text). */
export function overlapsHours(start: string, end: string, r: Pick<ResolvedDays, "timeFrom" | "timeTo">) {
  return (!r.timeFrom || end > r.timeFrom) && (!r.timeTo || start < r.timeTo);
}

/** A slot's wall-clock "HH:MM" (slot times are stored as clinic time in UTC fields). */
export const slotHHMM = (d: Date) => new Date(d).toISOString().slice(11, 16);

/**
 * Whether each doctor can do each service at a schedule rule — the batched form
 * of booking.serviceFit for many doctors at once: the doctor provides it, it is
 * active and bookable, the rule doesn't restrict it away, and the rule's branch
 * offers it.
 */
export async function loadServiceFit(doctorIds: readonly string[], serviceIds: readonly string[]) {
  const ids = [...new Set(serviceIds)];
  const [services, provided, ruleRows] = await Promise.all([
    prisma.service.findMany({
      where: { id: { in: ids }, isActive: true, bookable: true },
      select: { id: true, allBranches: true, branches: { select: { branchId: true } } },
    }),
    prisma.doctorService.findMany({
      where: { doctorId: { in: [...doctorIds] }, serviceId: { in: ids } },
      select: { doctorId: true, serviceId: true },
    }),
    prisma.ruleService.findMany({
      where: { rule: { doctorId: { in: [...doctorIds] } } },
      select: { ruleId: true, serviceId: true },
    }),
  ]);
  const svc = new Map(services.map((s) => [s.id, s]));
  const provides = new Set(provided.map((p) => `${p.doctorId}|${p.serviceId}`));
  const restricted = new Map<string, Set<string>>();
  for (const r of ruleRows) restricted.set(r.ruleId, (restricted.get(r.ruleId) ?? new Set()).add(r.serviceId));
  return {
    provides: (doctorId: string, serviceId: string) => provides.has(`${doctorId}|${serviceId}`),
    fits(doctorId: string, serviceId: string, ruleId: string, branchId: string | null) {
      const s = svc.get(serviceId);
      if (!s || !provides.has(`${doctorId}|${serviceId}`)) return false;
      const only = restricted.get(ruleId);
      if (only && !only.has(serviceId)) return false;
      return s.allBranches || (!!branchId && s.branches.some((b) => b.branchId === branchId));
    },
  };
}

export interface ScheduleQuery {
  clinicId: string;
  doctorIds?: string[] | null;
  /** Services the visit needs. */
  serviceIds?: string[] | null;
  /** "all" (default): every service must fit the rule; "any": at least one. */
  serviceMatch?: "all" | "any";
  specialtyId?: string | null;
  branchId?: string | null;
  sex?: "MALE" | "FEMALE" | null;
  days: ResolvedDays;
}

export interface ScheduleRow {
  ruleId: string;
  doctorId: string;
  doctorName: string;
  title: string | null;
  sex: "MALE" | "FEMALE" | null;
  dayOfWeek: DayOfWeek;
  from: string;
  to: string;
  branchId: string | null;
  branch: string | null;
  mode: AvailabilityMode;
}

/**
 * The publicly bookable weekly schedule rows (active doctor, active rule, not
 * referral-only, active branch) matching every filter, ordered by doctor then
 * weekday then start time.
 */
export async function findSchedule(q: ScheduleQuery): Promise<ScheduleRow[]> {
  const serviceIds = q.serviceIds?.length ? [...new Set(q.serviceIds)] : null;
  const rules = await prisma.availabilityRule.findMany({
    where: {
      clinicId: q.clinicId,
      isActive: true,
      referralOnly: false,
      ...(!!q.doctorIds?.length && { doctorId: { in: q.doctorIds } }),
      ...(q.branchId && { branchId: q.branchId }),
      ...(q.days.dows && { dayOfWeek: { in: [...q.days.dows] } }),
      OR: [{ branchId: null }, { branch: { isActive: true } }],
      doctor: {
        isActive: true,
        ...(q.specialtyId && { specialtyId: q.specialtyId }),
        ...(q.sex && { sex: q.sex }),
        // Narrow in SQL to doctors providing at least one asked service; the
        // exact per-rule fit is checked below.
        ...(serviceIds && { services: { some: { serviceId: { in: serviceIds } } } }),
      },
    },
    select: {
      id: true,
      doctorId: true,
      dayOfWeek: true,
      startTime: true,
      endTime: true,
      branchId: true,
      mode: true,
      branch: { select: { name: true } },
      doctor: { select: { fullName: true, title: true, sex: true } },
    },
    orderBy: [{ doctor: { fullName: "asc" } }, { doctorId: "asc" }, { startTime: "asc" }],
  });
  const fit = serviceIds ? await loadServiceFit([...new Set(rules.map((r) => r.doctorId))], serviceIds) : null;
  return rules
    .filter((r) => overlapsHours(r.startTime, r.endTime, q.days))
    .filter((r) => {
      if (!fit || !serviceIds) return true;
      const ok = (id: string) => fit.fits(r.doctorId, id, r.id, r.branchId);
      return q.serviceMatch === "any" ? serviceIds.some(ok) : serviceIds.every(ok);
    })
    .map((r) => ({
      ruleId: r.id,
      doctorId: r.doctorId,
      doctorName: r.doctor.fullName,
      title: r.doctor.title,
      sex: r.doctor.sex,
      dayOfWeek: r.dayOfWeek,
      from: r.startTime,
      to: r.endTime,
      branchId: r.branchId,
      branch: r.branch?.name ?? null,
      mode: r.mode,
    }))
    .sort(
      (a, b) =>
        a.doctorName.localeCompare(b.doctorName) ||
        a.doctorId.localeCompare(b.doctorId) ||
        DAY_KEYS.indexOf(a.dayOfWeek) - DAY_KEYS.indexOf(b.dayOfWeek) ||
        a.from.localeCompare(b.from)
    );
}

/** One schedule row as the model sees it; `dates` = the asked dates on that weekday. */
export function hoursEntry(r: ScheduleRow, days: ResolvedDays) {
  const dates = days.dates?.filter((d) => dowOf(d) === r.dayOfWeek);
  return {
    day: DAY_LABELS_AR[r.dayOfWeek],
    ...(dates?.length && { dates }),
    from: r.from,
    to: r.to,
    branchId: r.branchId,
    branch: r.branch,
    mode: modeTag(r.mode), // "slot" | "order" | "arrival" | "day"
  };
}

/** Rows grouped per doctor, in order. */
export function groupByDoctor(rows: ScheduleRow[]) {
  const out = new Map<string, { doctorId: string; doctorName: string; title: string | null; sex: ScheduleRow["sex"]; rows: ScheduleRow[] }>();
  for (const r of rows) {
    const g = out.get(r.doctorId) ?? { doctorId: r.doctorId, doctorName: r.doctorName, title: r.title, sex: r.sex, rows: [] };
    g.rows.push(r);
    out.set(r.doctorId, g);
  }
  return [...out.values()];
}
