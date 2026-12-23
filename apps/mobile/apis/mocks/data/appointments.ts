/**
 * Extra dummy data the appointments mocks need on top of the shared seed.
 * TEMPORARY — see apis/mocks/router.ts.
 */
import {
  AvailabilityMode,
  CreditType,
  Money,
  PackagePaymentStatus,
  PricingType,
} from '@/apis/@types/common';
import { PatientPackageBalance, PatientPackageDetail } from '@/apis/services/patientPackages/types';
import { offers, packages, services } from './catalog';
import { patientPackages } from './patientPackages';

/** Pricing comes from the catalog mocks, so the visit screens and service screens agree. */
export const pricingOf = (
  serviceId: string
): { type: PricingType; unitLabel?: string; min?: Money; max?: Money } => {
  const service = services.find((s) => s.id === serviceId);
  if (!service) return { type: 'FIXED' };
  return {
    type: service.pricingType,
    unitLabel: service.unitLabel ?? undefined,
    min: service.priceMin ?? undefined,
    max: service.priceMax ?? undefined,
  };
};

/** How each doctor's calendar works (SLOT_BASED unless listed). */
export const DOCTOR_MODES: Record<string, AvailabilityMode> = {
  'doc-4': 'ORDER_BASED',
  'doc-6': 'DAY_ONLY',
};

export const doctorMode = (doctorId: string): AvailabilityMode =>
  DOCTOR_MODES[doctorId] ?? 'SLOT_BASED';

/**
 * A usable balance of a patient package, as the visit screens see it. It is a
 * live view over the patient-packages mocks (`data/patientPackages.ts`):
 * consuming sessions or confirming payment here changes the same record the
 * packages screens show.
 */
export interface MockPatientPackage {
  id: string;
  patientId: string;
  packageId: string;
  name: string;
  serviceIds: string[];
  creditType: CreditType;
  available: number;
  paymentStatus: PackagePaymentStatus;
  pricePaid: Money;
}

const coveredServiceIds = (pp: PatientPackageDetail, balanceIndex: number): string[] => {
  const pkg = packages.find((p) => p.id === pp.packageId);
  const line = pkg?.items[balanceIndex] ?? pkg?.items[0];
  if (line) {
    return line.categoryId
      ? services.filter((s) => s.categoryId === line.categoryId).map((s) => s.id)
      : line.serviceIds;
  }
  // Offer gifts have no package: they cover what the offer targets.
  const offer = offers.find((o) => o.id === pp.offerId);
  return (offer?.targets ?? []).flatMap((t) =>
    t.serviceId
      ? [t.serviceId]
      : t.categoryId
        ? services.filter((s) => s.categoryId === t.categoryId).map((s) => s.id)
        : []
  );
};

const holdingView = (
  pp: PatientPackageDetail,
  balance: PatientPackageBalance,
  index: number
): MockPatientPackage => ({
  id: pp.id,
  patientId: pp.patientId,
  packageId: pp.packageId ?? '',
  name: pp.name,
  serviceIds: coveredServiceIds(pp, index),
  creditType: balance.creditType,
  pricePaid: pp.pricePaid,
  get available() {
    return Math.max(0, balance.total - balance.used - balance.reserved);
  },
  set available(value: number) {
    balance.used = Math.max(0, balance.total - balance.reserved - value);
  },
  get paymentStatus() {
    return pp.paymentStatus;
  },
  set paymentStatus(value: PackagePaymentStatus) {
    pp.paymentStatus = value;
    if (value === 'PAID' && !pp.paidAt) pp.paidAt = new Date().toISOString();
  },
});

/** Every balance line of every active patient package. */
export const allHoldings = (): MockPatientPackage[] =>
  patientPackages
    .filter((pp) => pp.status === 'ACTIVE')
    .flatMap((pp) => pp.balances.map((balance, index) => holdingView(pp, balance, index)));

export const packagesOfPatient = (patientId: string) =>
  allHoldings().filter((p) => p.patientId === patientId && p.available > 0);
