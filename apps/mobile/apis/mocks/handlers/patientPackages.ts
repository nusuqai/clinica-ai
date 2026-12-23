/** Dummy-data routes for the patientPackages feature. TEMPORARY — see apis/mocks/router.ts. */
import dayjs from 'dayjs';
import { ID, Money } from '@/apis/@types/common';
import { Package, PackageItem } from '@/apis/services/catalog/types';
import {
  AdjustBalanceBody,
  CancelPackageBody,
  ExtendPackageBody,
  PackageSaleQuote,
  PatientPackage,
  PatientPackageDetail,
  SellPackageBody,
} from '@/apis/services/patientPackages/types';
import { offerStatus, offers, packages } from '../data/catalog';
import { entry, patientPackages } from '../data/patientPackages';
import { MockRoute, mockError } from '../router';
import { findBranch, findPatient } from '../seed';
import { mockUser } from '../session';
import { at, day, newId, readBody } from '../utils';

const toSummary = ({
  patientName: _patientName,
  terms: _terms,
  ledger: _ledger,
  ...rest
}: PatientPackageDetail): PatientPackage => rest;

const findOr404 = (id: ID) => {
  const found = patientPackages.find((p) => p.id === id);
  if (!found) throw mockError(404, 'باقة المريض غير موجودة');
  return found;
};

const findPackageOr404 = (id: ID | undefined) => {
  const pkg = packages.find((p) => p.id === id);
  if (!pkg) throw mockError(404, 'الباقة غير موجودة');
  return pkg;
};

const itemLabel = (line: PackageItem) =>
  line.categoryName ? `كل خدمات ${line.categoryName}` : line.serviceNames.join('، ');

const itemLine = (line: PackageItem) =>
  `${line.quantity} ${line.creditType === 'UNITS' ? 'وحدة' : 'جلسة'} - ${itemLabel(line)}`;

/** Branch override, then the best live offer on the package. */
function quotePrice(pkg: Package, branchId: ID): { price: Money; offerLabel: string | null } {
  const base = Number(pkg.branches.find((b) => b.branchId === branchId)?.price ?? pkg.price);
  const offer = offers.find(
    (o) =>
      offerStatus(o) === 'ACTIVE' &&
      (o.allBranches || o.branchIds.includes(branchId)) &&
      o.targets.some((t) => t.packageId === pkg.id || t.categoryId === pkg.categoryId)
  );
  if (!offer) return { price: String(base), offerLabel: null };
  const value = offer.value ?? 0;
  const price =
    offer.type === 'PERCENT_OFF'
      ? Math.round(base * (1 - value / 100))
      : offer.type === 'AMOUNT_OFF'
        ? Math.max(0, base - value)
        : offer.type === 'FIXED_PRICE'
          ? value
          : base;
  return { price: String(price), offerLabel: offer.label };
}

const refreshStatus = (pp: PatientPackageDetail) => {
  if (pp.status === 'CANCELLED') return;
  if (pp.expiresAt < day(0)) pp.status = 'EXPIRED';
  else if (pp.balances.every((b) => b.used >= b.total)) pp.status = 'USED_UP';
  else pp.status = 'ACTIVE';
};

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/patients/:id/packages',
    handler: ({ params }): PatientPackage[] =>
      patientPackages.filter((p) => p.patientId === params.id).map(toSummary),
  },
  {
    method: 'GET',
    path: '/patient-packages/quote',
    handler: ({ query }): PackageSaleQuote => {
      const pkg = findPackageOr404(query.packageId);
      const branchId = query.branchId ?? 'br-1';
      return {
        packageId: pkg.id,
        name: pkg.name,
        basePrice: pkg.price,
        ...quotePrice(pkg, branchId),
        validityDays: pkg.validityDays,
        expiresAt: day(pkg.validityDays),
        includes: pkg.items.map(itemLine),
        terms: pkg.terms,
      };
    },
  },
  {
    method: 'GET',
    path: '/patient-packages/:id',
    handler: ({ params }): PatientPackageDetail => findOr404(params.id),
  },
  {
    method: 'POST',
    path: '/patient-packages',
    handler: ({ body }): PatientPackageDetail => {
      const {
        patientId = 'pt-1',
        packageId,
        branchId = 'br-1',
        isPaid,
        note,
      } = readBody<SellPackageBody>(body);
      const pkg = findPackageOr404(packageId);
      const { price, offerLabel } = quotePrice(pkg, branchId);
      const now = at(0);
      const staff = mockUser().fullName;
      const balances = pkg.items.map((line) => ({
        id: newId('ppb'),
        creditType: line.creditType,
        total: line.quantity,
        used: 0,
        reserved: 0,
        label: itemLabel(line),
      }));
      const sold: PatientPackageDetail = {
        id: newId('ppk'),
        patientId,
        patientName: findPatient(patientId).fullName,
        packageId: pkg.id,
        branchId,
        branchName: findBranch(branchId).name,
        name: pkg.name,
        source: 'PURCHASE',
        offerId: offerLabel ? (offers.find((o) => o.label === offerLabel)?.id ?? null) : null,
        basePrice: pkg.price,
        pricePaid: price,
        purchasedAt: now,
        expiresAt: day(pkg.validityDays),
        status: 'ACTIVE',
        paymentStatus: isPaid ? 'PAID' : 'UNPAID',
        paidAt: isPaid ? now : null,
        terms: pkg.terms,
        balances,
        ledger: balances
          .map((b) => entry('PURCHASE', b.total, b.label, now, note?.trim() || null, staff))
          .reverse(),
      };
      patientPackages.unshift(sold);
      pkg.soldCount += 1;
      return sold;
    },
  },
  {
    method: 'POST',
    path: '/patient-packages/:id/confirm-payment',
    handler: ({ params }): PatientPackageDetail => {
      const pp = findOr404(params.id);
      pp.paymentStatus = 'PAID';
      pp.paidAt = at(0);
      return pp;
    },
  },
  {
    method: 'POST',
    path: '/patient-packages/:id/adjust',
    handler: ({ params, body }): PatientPackageDetail => {
      const pp = findOr404(params.id);
      const {
        balanceId,
        direction = 'ADD',
        quantity = 0,
        reason = '',
      } = readBody<AdjustBalanceBody>(body);
      const line = pp.balances.find((b) => b.id === balanceId);
      if (!line) throw mockError(404, 'الرصيد غير موجود');
      const available = line.total - line.used - line.reserved;
      if (direction === 'REMOVE' && quantity > available) {
        throw mockError(400, 'الكمية أكبر من الرصيد المتاح');
      }
      const signed = direction === 'ADD' ? quantity : -quantity;
      line.total += signed;
      pp.ledger.unshift(
        entry('ADJUST', signed, line.label, at(0), reason || null, mockUser().fullName)
      );
      refreshStatus(pp);
      return pp;
    },
  },
  {
    method: 'POST',
    path: '/patient-packages/:id/extend',
    handler: ({ params, body }): PatientPackageDetail => {
      const pp = findOr404(params.id);
      const { expiresAt, reason = '' } = readBody<ExtendPackageBody>(body);
      if (!expiresAt) throw mockError(400, 'تاريخ الانتهاء مطلوب');
      pp.expiresAt = dayjs(expiresAt).format('YYYY-MM-DD');
      pp.ledger.unshift(entry('EXTEND', 0, null, at(0), reason || null, mockUser().fullName));
      refreshStatus(pp);
      return pp;
    },
  },
  {
    method: 'POST',
    path: '/patient-packages/:id/cancel',
    handler: ({ params, body }): PatientPackageDetail => {
      const pp = findOr404(params.id);
      const { reason = '' } = readBody<CancelPackageBody>(body);
      const staff = mockUser().fullName;
      pp.balances.forEach((line) => {
        const remaining = line.total - line.used;
        if (remaining > 0) {
          pp.ledger.unshift(entry('CANCEL', -remaining, line.label, at(0), reason || null, staff));
        }
        line.reserved = 0;
      });
      pp.status = 'CANCELLED';
      return pp;
    },
  },
];

export default routes;
