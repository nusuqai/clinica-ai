import "#server-only";
import { Role } from "@prisma/client";
import { can, type ClinicContext } from "../../lib/auth-context";
import { inBranchScope, type BranchScope } from "../../lib/branch-scope";
import { modeTag, type DayModeTag } from "../../lib/availability/modes";
import { expectedTimeAfter } from "../../lib/availability/queue-time";
import { dayKey } from "../../lib/offers";
import { prisma } from "../../lib/prisma";
import type { PreviewBookingInput } from "../../lib/validations/booking";
import { err, ok, type Result } from "./_result";
import { lengthWith, resolveBookingItems, serviceFit, visitMinutes } from "./booking";
import { listPublicServices } from "./catalog";
import { usablePackagesFor } from "./packages";
import { getOrderBookingInfo, getOrderRuleForDate } from "./queue";
import { isClinicPatient } from "./users";

// What the booking screen offers before anything is booked, for a patient and for the team
// booking on their behalf: a doctor's services, a queue day's state, and the exact price.

export interface BookableService {
  id: string;
  name: string;
  categoryName: string;
  pricingType: string;
  unitLabel: string | null;
  durationMin: number | null;
  /** The practitioner's price (their override, else the service price). */
  price: number | null;
  /** AFTER_SERVICE only: optional expected price range. */
  priceMin: number | null;
  priceMax: number | null;
  offerLabel: string | null;
  description: string | null;
  prepInstructions: string | null;
}

/** What an active doctor of the clinic can be booked for. */
export async function listBookableServices(
  clinicId: string,
  doctorId: string
): Promise<BookableService[]> {
  const doctor = await prisma.doctor.findFirst({
    where: { id: doctorId, clinicId, isActive: true },
    select: { services: { select: { serviceId: true, price: true, durationMin: true } } },
  });
  if (!doctor || doctor.services.length === 0) return [];
  const own = new Map(doctor.services.map((s) => [s.serviceId, s]));
  const services = await listPublicServices(clinicId, { ids: [...own.keys()] });
  return services
    .filter((s) => s.bookable)
    .map((s) => {
      const override = own.get(s.id);
      return {
        id: s.id,
        name: s.name,
        categoryName: s.categoryName,
        pricingType: s.pricingType,
        unitLabel: s.unitLabel,
        durationMin: override?.durationMin ?? s.durationMin,
        price: override?.price != null ? Number(override.price) : s.price,
        priceMin: s.priceMin,
        priceMax: s.priceMax,
        offerLabel: s.offer?.label ?? null,
        description: s.description,
        prepInstructions: s.prepInstructions,
      };
    });
}

export interface QueueDay {
  /** "order": the number is given now. "arrival": at check-in. "day": the team sets the time. */
  mode: DayModeTag;
  available: boolean;
  remaining: number | null;
  nextOrderNumber: number;
  currentOrder: number | null;
  estimatedDurationMin: number | null;
  expectedTime: string | null;
}

/** The state of a day booked without fixed times, for these services; null when the doctor
 *  has no such day. */
export async function getQueueDay(
  doctorId: string,
  date: Date,
  serviceIds: string[] | undefined,
  scope: BranchScope
): Promise<QueueDay | null> {
  const [length, fit, probe] = await Promise.all([
    visitMinutes(doctorId, serviceIds),
    serviceFit(doctorId, serviceIds),
    getOrderBookingInfo(doctorId, date, null, scope),
  ]);
  if (!probe) return null;
  // Services without a duration take the day's own, known only now.
  const need = lengthWith(length, probe.estimatedDurationMin ?? 15);
  const info = need
    ? await getOrderBookingInfo(doctorId, date, null, scope, { durationMin: need })
    : probe;
  if (!info) return null;
  const mode = modeTag(info.mode) as DayModeTag;
  // The other modes give no number at booking, so a position or time would mislead.
  const numbered = mode === "order";
  return {
    mode,
    available: info.available && (!fit || fit(info.ruleId, info.branchId)),
    remaining: info.remaining,
    nextOrderNumber: info.booked + 1,
    currentOrder: numbered && info.trackCurrentOrder ? info.currentOrder : null,
    estimatedDurationMin: info.estimatedDurationMin,
    // The next booking starts after every minute already booked into the day.
    expectedTime: numbered ? expectedTimeAfter(info.sessionStart, info.bookedMinutes) : null,
  };
}

export interface PreviewLine {
  serviceId: string;
  serviceName: string;
  quantity: number;
  unitLabel: string | null;
  /** AFTER_SERVICE: expected price range shown while the price is unknown. */
  priceMin: number | null;
  priceMax: number | null;
  basePrice: number | null;
  unitPrice: number | null;
  total: number | null;
  offerLabel: string | null;
  discount: number | null;
  durationMin: number;
  patientPackageId: string | null;
  /** The patient's packages that could pay this line on this visit. */
  packages: {
    patientPackageId: string;
    name: string;
    available: number;
    creditType: string;
    expiresOn: string;
  }[];
}

export interface BookingPreview {
  lines: PreviewLine[];
  estimatedTotal: number | null;
  totalDurationMin: number;
}

/** Prices the chosen services on a slot or a day: exactly what the booking will save. */
export async function previewBooking(
  ctx: ClinicContext,
  input: PreviewBookingInput
): Promise<Result<BookingPreview>> {
  const visit = await findVisit(ctx, input);
  if (!visit.ok) return visit;
  const { rule, visitDay } = visit.data;
  const patientId = await packageOwner(ctx, input.patientId);

  const res = await resolveBookingItems(rule, visitDay, input.items, {
    patientId: patientId ?? undefined,
  });
  if (!res.ok) return res;

  const lines = await Promise.all(
    res.data.lines.map(async (l): Promise<PreviewLine> => {
      const usable =
        patientId && rule.branchId
          ? await usablePackagesFor(ctx.clinic.id, patientId, {
              branchId: rule.branchId,
              serviceId: l.serviceId,
              categoryId: l.categoryId,
              visitDay,
            })
          : [];
      return {
        serviceId: l.serviceId,
        serviceName: l.serviceName,
        quantity: l.quantity,
        unitLabel: l.unitLabel,
        priceMin: l.priceMin,
        priceMax: l.priceMax,
        basePrice: l.basePrice,
        unitPrice: l.unitPrice,
        total: l.total,
        offerLabel: l.offerLabel,
        discount: l.discount,
        durationMin: l.durationMin,
        patientPackageId: l.patientPackageId,
        packages: usable.map((p) => ({
          patientPackageId: p.patientPackageId,
          name: p.name,
          available: p.balance.available,
          creditType: p.balance.creditType,
          expiresOn: p.expiresOn,
        })),
      };
    })
  );
  const { estimatedTotal, totalDurationMin } = res.data;
  return ok({ lines, estimatedTotal, totalDurationMin });
}

type Visit = { rule: Parameters<typeof resolveBookingItems>[0]; visitDay: string };

/** The schedule rule, branch and day the visit falls on, within the caller's branches. */
async function findVisit(
  ctx: ClinicContext,
  { doctorId, slotId, date }: PreviewBookingInput
): Promise<Result<Visit>> {
  const clinicId = ctx.clinic.id;
  if (slotId) {
    const slot = await prisma.slot.findFirst({
      where: { id: slotId, doctorId, clinicId },
      include: { rule: { include: { services: { select: { serviceId: true } } } } },
    });
    if (!slot || !inBranchScope(ctx.branchIds, slot.branchId)) return err("الموعد غير موجود");
    const slotDurationMin = Math.round(
      (slot.endTime.getTime() - slot.startTime.getTime()) / 60_000
    );
    return ok({
      rule: {
        id: slot.ruleId ?? "",
        doctorId,
        clinicId,
        branchId: slot.branchId,
        slotDurationMin,
        estimatedDurationMin: null,
        services: slot.rule?.services ?? [],
      },
      visitDay: dayKey(slot.date),
    });
  }
  if (!date) return err("اختر الموعد أولاً");
  const rule = await getOrderRuleForDate(doctorId, new Date(date), null, ctx.branchIds);
  if (!rule || rule.clinicId !== clinicId) return err("لا يوجد دوام في هذا اليوم");
  const services = await prisma.ruleService.findMany({
    where: { ruleId: rule.id },
    select: { serviceId: true },
  });
  return ok({ rule: { ...rule, services }, visitDay: date });
}

/** Whose packages may pay: the patient's own, or those of the patient the team books for. */
async function packageOwner(ctx: ClinicContext, patientId: string | null | undefined) {
  if (ctx.role === Role.PATIENT) return ctx.user.id;
  if (!patientId || !can(ctx, "appointments")) return null;
  return (await isClinicPatient(patientId, ctx.clinic.id)) ? patientId : null;
}
