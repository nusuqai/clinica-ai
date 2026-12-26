import "#server-only";
import { branchIdFilter, doctorBranchFilter, type BranchScope } from "../../lib/branch-scope";
import { prisma } from "../../lib/prisma";
import { AccountTakenError, createAccount, deleteAccount, emailsByIds } from "./accounts";
import { hashPassword } from "../../lib/auth/password";
import { personSearch, personSearchSql } from "./_search";
import { ok, err, type Result } from "./_result";
import { fittingStartSlots, lengthWith, serviceFit, visitMinutes } from "./booking";
import { mapPage, paginate, type PageRequest, type Paginated } from "../../lib/pagination";
import type { RuleDraft } from "../../lib/validations/availability";
import { getBranchDayWindow, doctorWorksAtBranch } from "./branches";
import { blockNewSlotsForOperations } from "./operations";
import {
  DAY_BOOKED_MODES,
  isDayBookedMode,
  isDayOnlyMode,
  isQueueMode,
} from "../../lib/availability/modes";
import {
  assertCanActivateDoctor,
  isSoloClinic,
  SoloDoctorError,
  SOLO_DOCTOR_LIMIT_ERROR,
  SOLO_SPECIALTY_REQUIRED_ERROR,
} from "./clinic-kind";
import {
  AppointmentStatus,
  AvailabilityMode,
  Role,
  type Doctor,
  type DayOfWeek,
  type DoctorSex,
  type DoctorTitle,
  type Prisma,
  QueueCapType,
} from "@prisma/client";

// ─── Types ────────────────────────────────────────────────────────────────────

// A doctor is now a standalone record with its own name/contact. We keep a
// `profile`-shaped view (synthesized from the doctor's own fields, plus the
// linked account when there is one) so existing UI keeps working unchanged.
// `specialty` is synthesized from the linked Specialty row's name (empty string
// when unassigned), so read paths that expect a specialty string keep working
// after the free-text column was normalized into the `specialties` table.
// Prices live on services now (DoctorService / Service), not on the doctor.
export type DoctorWithProfile = Doctor & {
  profile: {
    fullName: string;
    phone: string | null;
    avatarUrl: string | null;
    createdAt: Date;
  };
  specialty: string;
  branchIds: string[];
  email?: string;
  _count: { appointments: number };
};

type DoctorRow = Doctor & {
  profile: { avatarUrl: string | null; createdAt: Date } | null;
  specialty: { name: string } | null;
  branches: { branchId: string }[];
  _count: { appointments: number };
};

function toView(d: DoctorRow, email?: string): DoctorWithProfile {
  return {
    ...d,
    specialty: d.specialty?.name ?? "",
    profile: {
      fullName: d.fullName,
      phone: d.phone,
      avatarUrl: d.profile?.avatarUrl ?? null,
      createdAt: d.profile?.createdAt ?? new Date(0),
    },
    branchIds: d.branches.map((b) => b.branchId),
    ...(email !== undefined ? { email } : {}),
  };
}

const linkedProfileSelect = {
  profile: { select: { avatarUrl: true, createdAt: true } },
  specialty: { select: { name: true } },
  branches: { select: { branchId: true } },
  _count: { select: { appointments: true } },
} as const;

export interface CreateDoctorInput {
  clinicId: string;
  fullName: string;
  phone?: string;
  title?: DoctorTitle | null;
  sex?: DoctorSex | null;
  qualifications?: string | null;
  expertiseAreas?: string | null;
  specialtyId?: string | null;
  bio?: string | null;
  yearsOfExperience?: number | null;
  requiresAdvanceBooking?: boolean;
  acceptsChildren?: boolean;
  branchIds?: string[];
}

export interface CreateDoctorAccountInput extends CreateDoctorInput {
  email: string;
  password: string;
}

export interface UpdateDoctorInput {
  doctorId: string;
  clinicId: string;
  title?: DoctorTitle | null;
  sex?: DoctorSex | null;
  qualifications?: string | null;
  expertiseAreas?: string | null;
  specialtyId?: string | null;
  bio?: string | null;
  yearsOfExperience?: number | null;
  requiresAdvanceBooking?: boolean;
  acceptsChildren?: boolean;
  fullName?: string;
  phone?: string | null;
  branchIds?: string[];
}

export interface CreateRuleInput {
  doctorId: string;
  branchId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  slotDurationMin?: number;
  clinicId: string;
  /** Reserve this rule's slots for doctor referrals (not directly bookable). */
  referralOnly?: boolean;
  /** Free-text admin/doctor note about this rule. */
  note?: string | null;
  /** SLOT_BASED (default), a queue mode, or DAY_ONLY. */
  mode?: AvailabilityMode;
  /** Order-based only: estimated minutes per patient. */
  estimatedDurationMin?: number | null;
  /** Order-based only: max bookings per day. */
  dailyCap?: number | null;
  /** Queue modes: NONE / PATIENTS (dailyCap) / MINUTES (dailyCapMinutes). */
  capType?: QueueCapType;
  dailyCapMinutes?: number | null;
  /** Only these services may be booked on the rule (must be the doctor's). */
  serviceIds?: string[];
}

export type DoctorSlot = {
  id: string;
  date: Date;
  startTime: Date;
  endTime: Date;
  isBlocked: boolean;
  ruleId: string | null;
  appointment: {
    id: string;
    status: AppointmentStatus;
    patient: { fullName: string };
  } | null;
};

// ─── Queries ──────────────────────────────────────────────────────────────────

export async function listActiveDoctors(clinicId: string): Promise<DoctorWithProfile[]> {
  const doctors = await prisma.doctor.findMany({
    where: { clinicId, isActive: true },
    include: linkedProfileSelect,
    orderBy: { fullName: "asc" },
  });
  return doctors.map((d) => toView(d));
}

/** The services a visit is for — narrows availability to where they fit. */
export interface VisitFilter {
  serviceIds?: string[] | null;
}

export async function getAvailableSlotsForBooking(
  doctorId: string,
  date: Date,
  branchScope?: BranchScope,
  visit?: VisitFilter
): Promise<
  {
    id: string;
    startTime: Date;
    endTime: Date;
    branchId: string | null;
    branch: { id: string; name: string } | null;
  }[]
> {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);
  const now = new Date();

  // Load the whole day (held ones too) so a long visit's run can be checked.
  const [day, fit, minutes] = await Promise.all([
    prisma.slot.findMany({
      where: {
        doctorId,
        date: { gte: dayStart, lte: dayEnd },
        startTime: { gt: now },
        ...branchIdFilter(branchScope),
      },
      include: { branch: { select: { id: true, name: true } } },
      orderBy: { startTime: "asc" },
    }),
    serviceFit(doctorId, visit?.serviceIds),
    visitMinutes(doctorId, visit?.serviceIds),
  ]);
  return fittingStartSlots(fit ? day.filter((s) => fit(s.ruleId, s.branchId)) : day, minutes).map(
    (s) => ({
      id: s.id,
      startTime: s.startTime,
      endTime: s.endTime,
      branchId: s.branchId,
      branch: s.branch,
    })
  );
}

/**
 * Referral booking view: every bookable slot for a doctor on a date, INCLUDING
 * referral-only ones (each flagged). Used by the referring-doctor flow so a
 * doctor can place a patient into another doctor's reserved referral slots.
 */
export async function getReferralSlotsForBooking(
  doctorId: string,
  date: Date,
  visit?: VisitFilter
): Promise<
  {
    id: string;
    startTime: Date;
    endTime: Date;
    branchId: string | null;
    branch: { id: string; name: string } | null;
    referralOnly: boolean;
  }[]
> {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);
  const now = new Date();

  const [day, fit, minutes] = await Promise.all([
    prisma.slot.findMany({
      where: { doctorId, date: { gte: dayStart, lte: dayEnd }, startTime: { gt: now } },
      include: { branch: { select: { id: true, name: true } } },
      orderBy: { startTime: "asc" },
    }),
    serviceFit(doctorId, visit?.serviceIds),
    visitMinutes(doctorId, visit?.serviceIds),
  ]);
  return fittingStartSlots(fit ? day.filter((s) => fit(s.ruleId, s.branchId)) : day, minutes, {
    allowReferralOnly: true,
  }).map((s) => ({
    id: s.id,
    startTime: s.startTime,
    endTime: s.endTime,
    branchId: s.branchId,
    branch: s.branch,
    referralOnly: s.referralOnly,
  }));
}

export interface AvailableDay {
  /** YYYY-MM-DD */
  date: string;
  mode: AvailabilityMode;
}

/**
 * Days a patient can book with a doctor, each tagged with its scheduling mode so
 * the booking UI knows whether to load time-slots or a queue view:
 *  - SLOT_BASED days come from generated (unbooked, non-blocked) Slot rows.
 *  - ORDER_BASED days are synthesized from active queue rules — they have no
 *    Slot rows; a day is offered when it's a matching weekday within the window,
 *    not in the past, and the day's queue hasn't hit its cap.
 */
export async function getAvailableDaysForBooking(
  doctorId: string,
  daysAhead = 60,
  branchScope?: BranchScope,
  visit?: VisitFilter
): Promise<AvailableDay[]> {
  const [fit, minutes] = await Promise.all([
    serviceFit(doctorId, visit?.serviceIds),
    visitMinutes(doctorId, visit?.serviceIds),
  ]);
  const now = new Date();
  const until = new Date(now);
  until.setDate(until.getDate() + daysAhead);

  // ── Slot-based days ─────────────────────────────────────────────────────────
  // Every slot in the window (held too): a day counts only if some start time
  // fits the whole visit.
  const windowSlots = await prisma.slot.findMany({
    where: {
      doctorId,
      startTime: { gt: now },
      date: { lte: until },
      ...branchIdFilter(branchScope),
    },
    select: {
      id: true,
      ruleId: true,
      branchId: true,
      date: true,
      startTime: true,
      endTime: true,
      isBlocked: true,
      referralOnly: true,
      heldById: true,
    },
  });
  const slots = fittingStartSlots(
    fit ? windowSlots.filter((s) => fit(s.ruleId, s.branchId)) : windowSlots,
    minutes
  );
  const byDate = new Map<string, AvailabilityMode>();
  for (const s of slots) {
    byDate.set(s.date.toISOString().split("T")[0], AvailabilityMode.SLOT_BASED);
  }

  // ── Day-booked days (order / arrival / day-only) ─────────────────────────────
  const orderRules = await prisma.availabilityRule.findMany({
    where: {
      doctorId,
      isActive: true,
      mode: { in: DAY_BOOKED_MODES },
      referralOnly: false, // referral-only rules aren't directly bookable
      // queue booking requires a concrete branch (inside the staff scope, if any)
      branchId: branchScope == null ? { not: null } : { in: [...branchScope] },
    },
    select: {
      id: true,
      dayOfWeek: true,
      capType: true,
      dailyCap: true,
      dailyCapMinutes: true,
      estimatedDurationMin: true,
      slotDurationMin: true,
      branchId: true,
      endTime: true,
      mode: true,
    },
  });

  if (orderRules.length > 0) {
    const todayUTC = new Date(now);
    todayUTC.setUTCHours(0, 0, 0, 0);
    const todayStr = todayUTC.toISOString().split("T")[0];

    // Preload the window's day queues once so cap checks don't hit the DB per day.
    const queues = await prisma.doctorDayQueue.findMany({
      where: { doctorId, date: { gte: todayUTC, lte: until } },
      select: {
        date: true,
        branchId: true,
        nextOrder: true,
        capType: true,
        dailyCap: true,
        dailyCapMinutes: true,
        bookedMinutes: true,
      },
    });
    const queueByKey = new Map<string, (typeof queues)[number]>();
    for (const q of queues) {
      queueByKey.set(`${q.date.toISOString().split("T")[0]}|${q.branchId ?? ""}`, q);
    }
    for (const rule of orderRules) {
      if (fit && !fit(rule.id, rule.branchId)) continue;
      const targetDay = DAY_MAP[rule.dayOfWeek];
      const cur = new Date(todayUTC);
      while (cur <= until) {
        if (cur.getUTCDay() === targetDay) {
          const dateStr = cur.toISOString().split("T")[0];
          // Skip today once the session's end time has passed.
          let include = true;
          if (dateStr === todayStr) {
            const [eh, em] = rule.endTime.split(":").map(Number);
            const endMs = new Date(cur).setUTCHours(eh, em, 0, 0);
            if (now.getTime() >= endMs) include = false;
          }
          if (include && !byDate.has(dateStr)) {
            const q = queueByKey.get(`${dateStr}|${rule.branchId ?? ""}`);
            const capType = q?.capType ?? rule.capType;
            const booked = q ? q.nextOrder - 1 : 0;
            const cap = q ? q.dailyCap : rule.dailyCap;
            const capMin = q ? q.dailyCapMinutes : rule.dailyCapMinutes;
            const fits =
              capType === "PATIENTS"
                ? cap == null || booked < cap
                : capType === "MINUTES"
                  ? capMin == null ||
                    capMin - (q?.bookedMinutes ?? 0) >=
                      Math.max(
                        1,
                        lengthWith(minutes, rule.estimatedDurationMin ?? rule.slotDurationMin) ?? 1
                      )
                  : true;
            if (fits) byDate.set(dateStr, rule.mode);
          }
        }
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
    }
  }

  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, mode]) => ({ date, mode }));
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface DoctorFilters {
  /** Name or phone (see personSearch). */
  query?: string;
  specialtyId?: string;
  /** Part of the specialty's name, case-insensitive — when the id isn't known. */
  specialtyName?: string;
  branchId?: string;
  /** "active" | "inactive"; anything else = both. */
  status?: string;
  acceptsChildren?: boolean;
  /** Only practitioners who provide this service. */
  serviceId?: string;
  sex?: "MALE" | "FEMALE";
  /** Branch scope of the acting staff member (null/undefined = every branch):
   *  only doctors who work at one of those branches. Set server-side. */
  branchScope?: BranchScope;
}

// The WHERE every doctor list runs in the database — before LIMIT/OFFSET and in
// the count. Filters arrive from the URL and client actions: malformed values
// are ignored rather than let Prisma throw.
function doctorWhere(clinicId: string, f: DoctorFilters): Prisma.DoctorWhereInput {
  const search = personSearch(f.query);
  const specialtyName = f.specialtyName?.trim();
  return {
    clinicId,
    ...(search ?? {}),
    ...(f.specialtyId && UUID_RE.test(f.specialtyId) && { specialtyId: f.specialtyId }),
    ...(specialtyName && {
      specialty: { name: { contains: specialtyName, mode: "insensitive" as const } },
    }),
    ...(typeof f.acceptsChildren === "boolean" && { acceptsChildren: f.acceptsChildren }),
    ...(f.serviceId &&
      UUID_RE.test(f.serviceId) && { services: { some: { serviceId: f.serviceId } } }),
    ...((f.sex === "MALE" || f.sex === "FEMALE") && { sex: f.sex }),
    // The picked branch and the staff scope are separate conditions on the same
    // relation, so they are ANDed — the picker can only narrow the scope.
    AND: [
      ...(f.branchId && UUID_RE.test(f.branchId)
        ? [{ branches: { some: { branchId: f.branchId } } }]
        : []),
      doctorBranchFilter(f.branchScope),
    ],
    ...(f.status === "active" && { isActive: true }),
    ...(f.status === "inactive" && { isActive: false }),
  };
}

/** What the edit form needs of a doctor. */
export type EditableDoctor = Pick<
  DoctorWithProfile,
  | "id"
  | "title"
  | "sex"
  | "specialtyId"
  | "yearsOfExperience"
  | "requiresAdvanceBooking"
  | "acceptsChildren"
  | "branchIds"
  | "qualifications"
  | "expertiseAreas"
  | "bio"
> & { profile: { fullName: string } };

/** A row of the dashboard's doctors table. */
export type DoctorListItem = EditableDoctor &
  Pick<DoctorWithProfile, "specialty" | "isActive" | "_count">;

/** `listDoctorsPage`, with only what the dashboard's table and edit form show. */
export async function listDoctorItems(
  clinicId: string,
  filters: DoctorFilters,
  req: PageRequest
): Promise<Paginated<DoctorListItem>> {
  return mapPage(await listDoctorsPage(clinicId, filters, req), (d) => ({
    id: d.id,
    title: d.title,
    sex: d.sex,
    specialtyId: d.specialtyId,
    specialty: d.specialty,
    yearsOfExperience: d.yearsOfExperience,
    requiresAdvanceBooking: d.requiresAdvanceBooking,
    acceptsChildren: d.acceptsChildren,
    branchIds: d.branchIds,
    qualifications: d.qualifications,
    expertiseAreas: d.expertiseAreas,
    bio: d.bio,
    isActive: d.isActive,
    profile: { fullName: d.profile.fullName },
    _count: d._count,
  }));
}

/** One page of a clinic's doctors matching `filters`, by name. */
export async function listDoctorsPage(
  clinicId: string,
  filters: DoctorFilters,
  req: PageRequest
): Promise<Paginated<DoctorWithProfile>> {
  const where = doctorWhere(clinicId, filters);
  return paginate(
    req,
    async (args) => {
      const doctors = await prisma.doctor.findMany({
        where,
        include: linkedProfileSelect,
        orderBy: [{ fullName: "asc" }, { id: "asc" }],
        ...args,
      });
      return doctors.map((d) => toView(d));
    },
    () => prisma.doctor.count({ where })
  );
}

/** Doctors a patient has a completed visit or a record with here — history filter options. */
export async function listPatientHistoryDoctors(
  clinicId: string,
  patientId: string
): Promise<{ id: string; name: string }[]> {
  const doctors = await prisma.doctor.findMany({
    where: {
      clinicId,
      OR: [
        { appointments: { some: { patientId, status: AppointmentStatus.COMPLETED } } },
        { treatmentRecords: { some: { patientId } } },
      ],
    },
    select: { id: true, fullName: true },
    orderBy: { fullName: "asc" },
  });
  return doctors.map((d) => ({ id: d.id, name: d.fullName }));
}

/** Active-doctor count + per-specialty counts — the landing page's numbers. */
export async function activeDoctorStats(
  clinicId: string
): Promise<{ count: number; bySpecialty: { id: string; name: string; count: number }[] }> {
  const groups = await prisma.doctor.groupBy({
    by: ["specialtyId"],
    where: { clinicId, isActive: true },
    _count: { _all: true },
  });
  const ids = groups.flatMap((g) => (g.specialtyId ? [g.specialtyId] : []));
  const specialties = await prisma.specialty.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true },
  });
  const names = new Map(specialties.map((sp) => [sp.id, sp.name]));
  return {
    count: groups.reduce((sum, g) => sum + g._count._all, 0),
    bySpecialty: groups
      .flatMap((g) =>
        g.specialtyId && names.has(g.specialtyId)
          ? [{ id: g.specialtyId, name: names.get(g.specialtyId)!, count: g._count._all }]
          : []
      )
      .sort((a, b) => a.name.localeCompare(b.name, "ar")),
  };
}

export async function listDoctors(
  clinicId: string,
  branchScope?: BranchScope
): Promise<DoctorWithProfile[]> {
  const doctors = await prisma.doctor.findMany({
    where: { clinicId, ...doctorBranchFilter(branchScope) },
    include: linkedProfileSelect,
    orderBy: { fullName: "asc" },
  });
  const emailMap = await emailsByIds(doctors.flatMap((d) => (d.profileId ? [d.profileId] : [])));
  return doctors.map((d) => toView(d, d.profileId ? (emailMap.get(d.profileId) ?? "") : ""));
}

export async function getDoctor(
  doctorId: string,
  clinicId?: string,
  branchScope?: BranchScope
): Promise<DoctorWithProfile | null> {
  const doctor = await prisma.doctor.findFirst({
    where: {
      id: doctorId,
      ...(clinicId ? { clinicId } : {}),
      ...doctorBranchFilter(branchScope),
    },
    include: linkedProfileSelect,
  });
  if (!doctor) return null;

  const { profileId } = doctor;
  return toView(doctor, profileId ? ((await emailsByIds([profileId])).get(profileId) ?? "") : "");
}

/** Resolve the Doctor record for a logged-in user (via their linked account). */
export async function getDoctorByProfileId(
  profileId: string,
  clinicId?: string
): Promise<DoctorWithProfile | null> {
  const doctor = await prisma.doctor.findFirst({
    where: { profileId, ...(clinicId ? { clinicId } : {}) },
    include: linkedProfileSelect,
  });
  if (!doctor) return null;
  return toView(doctor);
}

// ─── Mutations ────────────────────────────────────────────────────────────────

/** Create a standalone doctor with NO login account (profileId stays null). */
export async function createDoctor(
  input: CreateDoctorInput
): Promise<Result<{ id: string; fullName: string }>> {
  try {
    // Solo clinic: one active doctor, and it must carry a specialty.
    if (!input.specialtyId && (await isSoloClinic(input.clinicId)))
      return err(SOLO_SPECIALTY_REQUIRED_ERROR);
    const doctor = await prisma.$transaction(async (tx) => {
      const blocked = await assertCanActivateDoctor(tx, input.clinicId);
      if (blocked) throw new SoloDoctorError(blocked);
      return tx.doctor.create({
        data: {
          clinicId: input.clinicId,
          fullName: input.fullName,
          phone: input.phone || null,
          title: input.title ?? null,
          sex: input.sex ?? null,
          qualifications: input.qualifications || null,
          expertiseAreas: input.expertiseAreas || null,
          specialtyId: input.specialtyId ?? null,
          bio: input.bio ?? null,
          yearsOfExperience: input.yearsOfExperience ?? null,
          requiresAdvanceBooking: input.requiresAdvanceBooking ?? true,
          acceptsChildren: input.acceptsChildren ?? false,
          isActive: true,
          ...(input.branchIds?.length && {
            branches: {
              create: [...new Set(input.branchIds)].map((branchId) => ({
                branchId,
                clinicId: input.clinicId,
              })),
            },
          }),
        },
      });
    });
    return ok({ id: doctor.id, fullName: doctor.fullName });
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل إنشاء الطبيب");
  }
}

/**
 * Create a doctor together with a login account that works at once: the account,
 * its DOCTOR membership and the Doctor row, all or nothing.
 */
export async function createDoctorAccount(
  input: CreateDoctorAccountInput
): Promise<Result<{ id: string; fullName: string }>> {
  // Solo clinic: fail fast. The locked re-check in the transaction is the real guard.
  if (await isSoloClinic(input.clinicId)) {
    if (!input.specialtyId) return err(SOLO_SPECIALTY_REQUIRED_ERROR);
    const active = await prisma.doctor.count({
      where: { clinicId: input.clinicId, isActive: true },
    });
    if (active > 0) return err(SOLO_DOCTOR_LIMIT_ERROR);
  }

  try {
    const passwordHash = await hashPassword(input.password);
    const doctor = await prisma.$transaction(async (tx) => {
      const blocked = await assertCanActivateDoctor(tx, input.clinicId);
      if (blocked) throw new SoloDoctorError(blocked);
      const userId = await createAccount(tx, {
        clinicId: input.clinicId,
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: Role.DOCTOR,
      });
      return tx.doctor.create({
        data: {
          clinicId: input.clinicId,
          profileId: userId,
          fullName: input.fullName,
          phone: input.phone || null,
          title: input.title ?? null,
          sex: input.sex ?? null,
          qualifications: input.qualifications || null,
          expertiseAreas: input.expertiseAreas || null,
          specialtyId: input.specialtyId ?? null,
          bio: input.bio ?? null,
          yearsOfExperience: input.yearsOfExperience ?? null,
          requiresAdvanceBooking: input.requiresAdvanceBooking ?? true,
          acceptsChildren: input.acceptsChildren ?? false,
          isActive: true,
          ...(input.branchIds?.length && {
            branches: {
              create: [...new Set(input.branchIds)].map((branchId) => ({
                branchId,
                clinicId: input.clinicId,
              })),
            },
          }),
        },
      });
    });

    return ok({ id: doctor.id, fullName: doctor.fullName });
  } catch (e) {
    if (e instanceof SoloDoctorError || e instanceof AccountTakenError) return err(e.message);
    const msg = e instanceof Error ? e.message : "خطأ غير متوقع";
    return err(`فشل إنشاء حساب الطبيب: ${msg}`);
  }
}

/** Attach a NEW login account to an existing account-less doctor. */
export async function linkDoctorAccount(
  doctorId: string,
  input: { email: string; password: string }
): Promise<Result<void>> {
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor) return err("الطبيب غير موجود");
  if (doctor.profileId) return err("هذا الطبيب لديه حساب بالفعل.");

  try {
    const passwordHash = await hashPassword(input.password);
    await prisma.$transaction(async (tx) => {
      const userId = await createAccount(tx, {
        clinicId: doctor.clinicId,
        fullName: doctor.fullName,
        email: input.email,
        phone: doctor.phone,
        passwordHash,
        role: Role.DOCTOR,
      });
      await tx.doctor.update({
        where: { id: doctorId },
        data: { profileId: userId },
      });
    });
    return ok(undefined);
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل ربط الحساب بالطبيب");
  }
}

export async function updateDoctor(input: UpdateDoctorInput): Promise<Result<void>> {
  try {
    // #38: the target doctor must belong to the caller's clinic — guards the admin
    // agent tool from editing another clinic's doctor by passing a foreign id.
    const owned = await prisma.doctor.findFirst({
      where: { id: input.doctorId, clinicId: input.clinicId },
      select: { id: true },
    });
    if (!owned) return err("الطبيب غير موجود");
    if (input.specialtyId === null && (await isSoloClinic(input.clinicId)))
      return err(SOLO_SPECIALTY_REQUIRED_ERROR);
    await prisma.$transaction(async (tx) => {
      await tx.doctor.update({
        where: { id: input.doctorId },
        data: {
          ...(input.fullName !== undefined && { fullName: input.fullName }),
          ...(input.phone !== undefined && { phone: input.phone }),
          ...(input.title !== undefined && { title: input.title }),
          ...(input.sex !== undefined && { sex: input.sex }),
          ...(input.qualifications !== undefined && {
            qualifications: input.qualifications,
          }),
          ...(input.expertiseAreas !== undefined && {
            expertiseAreas: input.expertiseAreas,
          }),
          ...(input.specialtyId !== undefined && { specialtyId: input.specialtyId }),
          ...(input.bio !== undefined && { bio: input.bio }),
          ...(input.yearsOfExperience !== undefined && {
            yearsOfExperience: input.yearsOfExperience,
          }),
          ...(input.requiresAdvanceBooking !== undefined && {
            requiresAdvanceBooking: input.requiresAdvanceBooking,
          }),
          ...(input.acceptsChildren !== undefined && {
            acceptsChildren: input.acceptsChildren,
          }),
        },
      });
      if (input.branchIds !== undefined) {
        const unique = [...new Set(input.branchIds)];
        await tx.doctorBranch.deleteMany({
          where: {
            doctorId: input.doctorId,
            branchId: { notIn: unique.length ? unique : ["__none__"] },
          },
        });
        if (unique.length) {
          await tx.doctorBranch.createMany({
            data: unique.map((branchId) => ({
              doctorId: input.doctorId,
              branchId,
              clinicId: input.clinicId,
            })),
            skipDuplicates: true,
          });
        }
      }
    });
    return ok(undefined);
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل تحديث بيانات الطبيب");
  }
}

export async function setDoctorActive(
  doctorId: string,
  isActive: boolean,
  clinicId?: string
): Promise<Result<void>> {
  try {
    // #38: when a clinic is given, only flip a doctor that belongs to it.
    const found = await prisma.$transaction(async (tx) => {
      const doctor = await tx.doctor.findFirst({
        where: { id: doctorId, ...(clinicId ? { clinicId } : {}) },
        select: { clinicId: true },
      });
      if (!doctor) return false;
      // Solo clinic: activating is refused while another doctor is active.
      if (isActive) {
        const blocked = await assertCanActivateDoctor(tx, doctor.clinicId, doctorId);
        if (blocked) throw new SoloDoctorError(blocked);
      }
      await tx.doctor.update({ where: { id: doctorId }, data: { isActive } });
      return true;
    });
    if (!found) return err("الطبيب غير موجود");
    return ok(undefined);
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل تحديث حالة الطبيب");
  }
}

/** Delete a doctor. If a login account is linked, also remove it. */
export async function deleteDoctor(doctorId: string): Promise<Result<void>> {
  try {
    const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
    if (!doctor) return err("الطبيب غير موجود");

    await prisma.doctor.delete({ where: { id: doctorId } });

    if (doctor.profileId) await deleteAccount(doctor.profileId);
    return ok(undefined);
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل حذف الطبيب");
  }
}

// ─── Availability Rules ───────────────────────────────────────────────────────

export async function listDoctorRules(
  doctorId: string,
  clinicId?: string,
  branchScope?: BranchScope
) {
  return prisma.availabilityRule.findMany({
    // #38: optional clinic scope; #52: optional staff branch scope
    where: { doctorId, ...(clinicId ? { clinicId } : {}), ...branchIdFilter(branchScope) },
    include: {
      branch: { select: { id: true, name: true } },
      services: { select: { serviceId: true, service: { select: { name: true } } } },
    },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
  });
}

/** A doctor's rules as the rule editors hold them. */
export async function listRuleDrafts(
  doctorId: string,
  clinicId: string,
  scope: BranchScope
): Promise<RuleDraft[]> {
  const rules = await listDoctorRules(doctorId, clinicId, scope);
  return rules.map((r) => ({
    id: r.id,
    branchId: r.branchId ?? "",
    dayOfWeek: r.dayOfWeek,
    startTime: r.startTime,
    endTime: r.endTime,
    slotDurationMin: r.slotDurationMin,
    mode: r.mode,
    estimatedDurationMin: r.estimatedDurationMin,
    capType: r.capType,
    dailyCap: r.dailyCap,
    dailyCapMinutes: r.dailyCapMinutes,
    serviceIds: r.services.map((x) => x.serviceId),
    referralOnly: r.referralOnly,
    note: r.note,
  }));
}

const DAY_LABELS_AR: Record<DayOfWeek, string> = {
  SUN: "الأحد",
  MON: "الإثنين",
  TUE: "الثلاثاء",
  WED: "الأربعاء",
  THU: "الخميس",
  FRI: "الجمعة",
  SAT: "السبت",
};

/**
 * Validates a proposed availability window against the branch: the doctor must
 * work at the branch, and (when the branch has hours configured for that day)
 * the window must fall inside the branch's open hours. A day with NO configured
 * hours row is treated as unconfigured and allowed. Returns an Arabic error
 * message, or null when valid. "HH:MM" strings compare lexicographically.
 */
export async function validateRuleAgainstBranch(
  doctorId: string,
  branchId: string,
  dayOfWeek: DayOfWeek,
  startTime: string,
  endTime: string
): Promise<string | null> {
  if (endTime <= startTime) return "وقت النهاية يجب أن يكون بعد وقت البداية.";

  if (!(await doctorWorksAtBranch(doctorId, branchId))) {
    return "هذا الطبيب لا يعمل في هذا الفرع. أضف الفرع إلى الطبيب أولاً.";
  }

  const window = await getBranchDayWindow(branchId, dayOfWeek);
  if (!window) return null; // branch hours not configured for this day → allow
  const dayLabel = DAY_LABELS_AR[dayOfWeek];
  if (window.isClosed) return `الفرع مغلق يوم ${dayLabel}. اختر يوماً آخر.`;
  if (!window.openTime || !window.closeTime) return null; // partially configured → allow
  if (startTime < window.openTime || endTime > window.closeTime) {
    return `الفرع يعمل يوم ${dayLabel} من ${window.openTime} إلى ${window.closeTime} فقط.`;
  }
  return null;
}

export async function createRule(input: CreateRuleInput): Promise<Result<{ id: string }>> {
  try {
    // #38: the doctor must belong to the clinic the rule is being created for.
    const doctorInClinic = await prisma.doctor.findFirst({
      where: { id: input.doctorId, clinicId: input.clinicId },
      select: { id: true },
    });
    if (!doctorInClinic) return err("الطبيب غير موجود");

    const validationError = await validateRuleAgainstBranch(
      input.doctorId,
      input.branchId,
      input.dayOfWeek,
      input.startTime,
      input.endTime
    );
    if (validationError) return err(validationError);

    const mode = input.mode ?? AvailabilityMode.SLOT_BASED;
    const queueMode = isQueueMode(mode);
    // Day-booked rules (queue modes + day-only) have no slots and may be capped.
    const dayBooked = isDayBookedMode(mode);
    // Queue cap: legacy callers send only dailyCap (→ PATIENTS when set).
    let capType: QueueCapType = !dayBooked
      ? QueueCapType.NONE
      : (input.capType ?? (input.dailyCap != null ? QueueCapType.PATIENTS : QueueCapType.NONE));
    // Day-only has no service minutes to fill: patients cap or none.
    if (isDayOnlyMode(mode) && capType === QueueCapType.MINUTES) capType = QueueCapType.NONE;
    const dailyCap = capType === QueueCapType.PATIENTS ? (input.dailyCap ?? null) : null;
    const dailyCapMinutes =
      capType === QueueCapType.MINUTES ? (input.dailyCapMinutes ?? null) : null;
    if (capType === QueueCapType.PATIENTS && (dailyCap == null || dailyCap < 1))
      return err("الحد الأقصى للحجوزات يجب أن يكون 1 على الأقل.");
    if (capType === QueueCapType.MINUTES && (dailyCapMinutes == null || dailyCapMinutes < 1))
      return err("الحد الأقصى بالدقائق يجب أن يكون دقيقة واحدة على الأقل.");

    // A rule may be limited to some of the doctor's own services.
    const serviceIds = [...new Set(input.serviceIds ?? [])];
    if (serviceIds.length) {
      const provided = await prisma.doctorService.count({
        where: { doctorId: input.doctorId, serviceId: { in: serviceIds } },
      });
      if (provided !== serviceIds.length)
        return err("اختر من الخدمات التي يقدّمها هذا الطبيب فقط.");
    }

    const rule = await prisma.availabilityRule.create({
      data: {
        doctorId: input.doctorId,
        branchId: input.branchId,
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        slotDurationMin: input.slotDurationMin ?? 30,
        clinicId: input.clinicId,
        mode,
        estimatedDurationMin: queueMode ? (input.estimatedDurationMin ?? null) : null,
        capType,
        dailyCap,
        dailyCapMinutes,
        services: { create: serviceIds.map((serviceId) => ({ serviceId })) },
        referralOnly: input.referralOnly ?? false,
        note: input.note?.trim() || null,
      },
    });
    // Day-booked rules (order / arrival / day-only) have no fixed slots.
    if (!dayBooked) await generateSlotsForRule(rule.id, 30);
    return ok({ id: rule.id });
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل إنشاء قاعدة التوفر");
  }
}

export async function deleteRule(ruleId: string, clinicId?: string): Promise<Result<void>> {
  try {
    // #38: when a clinic is given, refuse to delete a rule outside it.
    if (clinicId) {
      const rule = await prisma.availabilityRule.findFirst({
        where: { id: ruleId, clinicId },
        select: { id: true },
      });
      if (!rule) return err("القاعدة غير موجودة");
    }
    await prisma.slot.deleteMany({
      where: { ruleId, date: { gte: new Date() }, appointment: null },
    });
    await prisma.availabilityRule.delete({ where: { id: ruleId } });
    return ok(undefined);
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل حذف قاعدة التوفر");
  }
}

export async function toggleRuleActive(
  ruleId: string,
  isActive: boolean,
  clinicId?: string
): Promise<Result<void>> {
  try {
    // #38: scope the update to the clinic when one is given.
    const res = await prisma.availabilityRule.updateMany({
      where: { id: ruleId, ...(clinicId ? { clinicId } : {}) },
      data: { isActive },
    });
    if (res.count === 0) return err("القاعدة غير موجودة");
    return ok(undefined);
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل تحديث حالة القاعدة");
  }
}

// ─── Slot Generation ──────────────────────────────────────────────────────────

const DAY_MAP: Record<DayOfWeek, number> = {
  SUN: 0,
  MON: 1,
  TUE: 2,
  WED: 3,
  THU: 4,
  FRI: 5,
  SAT: 6,
};

export async function generateSlotsForRule(
  ruleId: string,
  daysAhead = 30,
  clinicId?: string
): Promise<Result<{ count: number }>> {
  try {
    const rule = await prisma.availabilityRule.findUnique({
      where: { id: ruleId },
    });
    if (!rule) return err("القاعدة غير موجودة");
    // #38: when a clinic is given, the rule must belong to it.
    if (clinicId && rule.clinicId !== clinicId) return err("القاعدة غير موجودة");

    // Queue rules (order / arrival) have no fixed slots — the day is implicitly
    // available and order numbers are handed out lazily (at booking for order,
    // at check-in for arrival). Nothing to generate; creating Slot rows here
    // would wrongly turn the rule slot-based.
    if (isDayBookedMode(rule.mode)) return ok({ count: 0 });

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const from = rule.generatedUntil
      ? new Date(Math.max(rule.generatedUntil.getTime() + 86_400_000, today.getTime()))
      : today;

    const until = new Date(today);
    until.setUTCDate(until.getUTCDate() + daysAhead);

    if (from >= until) return ok({ count: 0 });

    const targetDay = DAY_MAP[rule.dayOfWeek];
    const [startH, startM] = rule.startTime.split(":").map(Number);
    const [endH, endM] = rule.endTime.split(":").map(Number);
    const durationMs = rule.slotDurationMin * 60_000;

    const slotsToCreate: {
      doctorId: string;
      branchId: string | null;
      ruleId: string;
      date: Date;
      startTime: Date;
      endTime: Date;
      clinicId: string;
      referralOnly: boolean;
    }[] = [];

    const cur = new Date(from);
    while (cur < until) {
      if (cur.getUTCDay() === targetDay) {
        const slotDate = new Date(cur);
        const dayStartMs = new Date(cur).setUTCHours(startH, startM, 0, 0);
        const dayEndMs = new Date(cur).setUTCHours(endH, endM, 0, 0);

        let t = dayStartMs;
        while (t + durationMs <= dayEndMs) {
          slotsToCreate.push({
            doctorId: rule.doctorId,
            branchId: rule.branchId, // inherit the rule's branch
            ruleId: rule.id,
            date: slotDate,
            startTime: new Date(t),
            endTime: new Date(t + durationMs),
            clinicId: rule.clinicId,
            referralOnly: rule.referralOnly, // inherit the rule's referral flag
          });
          t += durationMs;
        }
      }
      cur.setUTCDate(cur.getUTCDate() + 1);
    }

    if (slotsToCreate.length > 0) {
      await prisma.slot.createMany({
        data: slotsToCreate,
        skipDuplicates: true,
      });
      // Operations already scheduled in this range hold the surgeon's time.
      await blockNewSlotsForOperations(rule.doctorId, from, until);
    }
    await prisma.availabilityRule.update({
      where: { id: ruleId },
      data: { generatedUntil: until },
    });

    return ok({ count: slotsToCreate.length });
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل توليد المواعيد");
  }
}

// ─── Slots ────────────────────────────────────────────────────────────────────

export async function listDoctorSlots(
  doctorId: string,
  options?: { from?: Date; to?: Date; clinicId?: string; branchScope?: BranchScope }
): Promise<DoctorSlot[]> {
  const from =
    options?.from ??
    (() => {
      const d = new Date();
      d.setUTCHours(0, 0, 0, 0);
      return d;
    })();
  const to =
    options?.to ??
    (() => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() + 30);
      return d;
    })();

  return prisma.slot.findMany({
    where: {
      doctorId,
      ...(options?.clinicId ? { clinicId: options.clinicId } : {}), // #38: optional clinic scope
      ...branchIdFilter(options?.branchScope),
      date: { gte: from, lte: to },
    },
    include: {
      appointment: {
        select: {
          id: true,
          status: true,
          patient: { select: { fullName: true } },
        },
      },
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  }) as Promise<DoctorSlot[]>;
}

export interface DaySlot {
  id: string;
  startTime: string;
  endTime: string;
  isBlocked: boolean;
  appointment: { status: AppointmentStatus; patientName: string } | null;
}

/** One day's slots ("YYYY-MM-DD"), with who booked them. */
export async function listDaySlots(
  doctorId: string,
  clinicId: string,
  scope: BranchScope,
  date: string
): Promise<DaySlot[]> {
  const slots = await listDoctorSlots(doctorId, {
    from: new Date(`${date}T00:00:00.000Z`),
    to: new Date(`${date}T23:59:59.999Z`),
    clinicId,
    branchScope: scope,
  });
  return slots.map((s) => ({
    id: s.id,
    startTime: s.startTime.toISOString(),
    endTime: s.endTime.toISOString(),
    isBlocked: s.isBlocked,
    appointment: s.appointment && {
      status: s.appointment.status,
      patientName: s.appointment.patient.fullName,
    },
  }));
}

export interface ScheduleDaySummary {
  /** YYYY-MM-DD */
  date: string;
  mode: AvailabilityMode;
  /** Slot-based days: per-status slot tallies for the collapsed header. */
  slotCounts?: { available: number; booked: number; blocked: number };
  /** Order-based days: bookings so far and the day's cap. */
  queue?: { booked: number; cap: number | null };
}

/**
 * Lightweight day index for the doctor's "available" admin tab, covering the
 * next 30 days. Slot-based days come from generated Slot rows; order-based days
 * come from DoctorDayQueue rows (which exist once the day has at least one queue
 * booking). Only cheap header tallies are computed here — the per-day slot rows
 * / queue patients are loaded lazily when a day is opened.
 */
export async function getDoctorScheduleDays(
  doctorId: string,
  daysAhead = 30,
  branchScope?: BranchScope
): Promise<ScheduleDaySummary[]> {
  const scope = branchIdFilter(branchScope);
  const from = new Date();
  from.setUTCHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setUTCDate(to.getUTCDate() + daysAhead);

  const byDate = new Map<string, ScheduleDaySummary>();

  // Slot-based days — one lightweight row per slot (no patient payload).
  const slots = await prisma.slot.findMany({
    where: { doctorId, date: { gte: from, lte: to }, ...scope },
    select: { date: true, isBlocked: true, appointment: { select: { id: true } } },
  });
  for (const s of slots) {
    const key = s.date.toISOString().split("T")[0];
    let day = byDate.get(key);
    if (!day) {
      day = {
        date: key,
        mode: AvailabilityMode.SLOT_BASED,
        slotCounts: { available: 0, booked: 0, blocked: 0 },
      };
      byDate.set(key, day);
    }
    if (s.appointment) day.slotCounts!.booked++;
    else if (s.isBlocked) day.slotCounts!.blocked++;
    else day.slotCounts!.available++;
  }

  // Queue days (order / arrival) — days that already have a queue (i.e. at least
  // one booking). The mode comes from the queue's rule so arrival days render
  // with their own controls; fall back to ORDER_BASED if the rule was deleted.
  const queues = await prisma.doctorDayQueue.findMany({
    where: { doctorId, date: { gte: from, lte: to }, ...scope },
    select: { date: true, nextOrder: true, dailyCap: true, rule: { select: { mode: true } } },
  });
  for (const q of queues) {
    const key = q.date.toISOString().split("T")[0];
    if (byDate.has(key)) continue; // a slot day already owns this date (rare overlap)
    byDate.set(key, {
      date: key,
      mode: q.rule?.mode ?? AvailabilityMode.ORDER_BASED,
      queue: { booked: q.nextOrder - 1, cap: q.dailyCap },
    });
  }

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

// ─── Doctor Dashboard Queries ─────────────────────────────────────────────────

export async function getDoctorStats(doctorId: string) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const todayEnd = new Date(today);
  todayEnd.setUTCHours(23, 59, 59, 999);

  const [todayCount, pendingCount, completedCount, totalCount, uniquePatients] = await Promise.all([
    prisma.appointment.count({
      where: { doctorId, slot: { date: { gte: today, lte: todayEnd } } },
    }),
    prisma.appointment.count({
      where: { doctorId, status: { in: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED] } },
    }),
    prisma.appointment.count({ where: { doctorId, status: AppointmentStatus.COMPLETED } }),
    prisma.appointment.count({ where: { doctorId } }),
    countDoctorPatients(doctorId),
  ]);

  return {
    todayCount,
    pendingCount,
    completedCount,
    totalCount,
    uniquePatientsCount: uniquePatients,
  };
}

export type DoctorPatient = {
  patientId: string;
  fullName: string;
  phone: string | null;
  lastAppointmentDate: Date | null;
  lastStatus: AppointmentStatus;
  totalAppointments: number;
};

/**
 * One page of the patients a doctor has seen, most recent visit first. Grouped
 * in SQL (one row per patient) so a doctor with years of history doesn't load
 * every appointment to build one page.
 */
export async function getDoctorPatients(
  doctorId: string,
  req: PageRequest,
  query?: string
): Promise<Paginated<DoctorPatient & { id: string }>> {
  return paginate(
    req,
    async ({ skip, take }) => {
      const rows = await prisma.$queryRaw<
        {
          patientId: string;
          fullName: string;
          phone: string | null;
          lastDate: Date | null;
          lastStatus: AppointmentStatus;
          total: number;
        }[]
      >`
        WITH v AS (
          SELECT a."patientId", a.status, a."createdAt",
                 COALESCE(s.date, a."bookingDate") AS d
          FROM appointments a
          LEFT JOIN slots s ON s.id = a."slotId"
          WHERE a."doctorId" = ${doctorId}::uuid
        ),
        agg AS (
          SELECT "patientId", COUNT(*)::int AS total FROM v GROUP BY "patientId"
        ),
        last AS (
          SELECT DISTINCT ON ("patientId") "patientId", status, d
          FROM v
          ORDER BY "patientId", d DESC NULLS LAST, "createdAt" DESC
        )
        SELECT last."patientId"::text AS "patientId", p."fullName", p.phone,
               last.d AS "lastDate", last.status::text AS "lastStatus", agg.total
        FROM last
        JOIN agg USING ("patientId")
        JOIN profiles p ON p.id = last."patientId"
        WHERE ${personSearchSql(query, "p")}
        ORDER BY last.d DESC NULLS LAST, last."patientId"
        LIMIT ${take} OFFSET ${skip}
      `;
      return rows.map((r) => ({
        id: r.patientId,
        patientId: r.patientId,
        fullName: r.fullName,
        phone: r.phone,
        lastAppointmentDate: r.lastDate,
        lastStatus: r.lastStatus,
        totalAppointments: r.total,
      }));
    },
    () => countDoctorPatients(doctorId, query)
  );
}

/** Distinct patients a doctor has had an appointment with (optionally searched). */
export function countDoctorPatients(doctorId: string, query?: string): Promise<number> {
  const search = personSearch(query);
  return prisma.profile.count({
    where: { appointments: { some: { doctorId } }, ...(search ?? {}) },
  });
}

// ─── Slots ────────────────────────────────────────────────────────────────────

export async function toggleSlotBlocked(slotId: string, clinicId?: string): Promise<Result<void>> {
  try {
    const slot = await prisma.slot.findUnique({
      where: { id: slotId },
      include: { appointment: { select: { id: true } } },
    });
    if (!slot) return err("الموعد غير موجود");
    // #38: when a clinic is given, the slot must belong to it.
    if (clinicId && slot.clinicId !== clinicId) return err("الموعد غير موجود");
    if (slot.appointment) return err("لا يمكن تعطيل موعد محجوز");
    if (slot.blockedByOperationId)
      return err("هذا الوقت محجوز لعملية جراحية — عدّل موعد العملية أو ألغِها لإتاحته");
    await prisma.slot.update({
      where: { id: slotId },
      data: { isBlocked: !slot.isBlocked },
    });
    return ok(undefined);
  } catch (e) {
    return err(e instanceof Error ? e.message : "فشل تغيير حالة الموعد");
  }
}
