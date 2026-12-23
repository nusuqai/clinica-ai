/**
 * Dummy patient packages (balances + ledgers). TEMPORARY — see apis/mocks/router.ts.
 * Patients, branches and catalog packages come from the shared seed / catalog data.
 */
import { ID, Money, PackageLedgerType } from '@/apis/@types/common';
import {
  PatientPackageBalance,
  PatientPackageDetail,
  PatientPackageLedgerEntry,
} from '@/apis/services/patientPackages/types';
import { findBranch, findPatient } from '../seed';
import { at, day } from '../utils';
import { packages } from './catalog';

const STAFF = { reception: 'رحاب عادل', manager: 'وليد شوقي' };

let ledgerCounter = 0;
export const entry = (
  type: PackageLedgerType,
  quantity: number,
  balanceLabel: string | null,
  createdAt: string,
  note: string | null = null,
  createdByName: string | null = STAFF.reception
): PatientPackageLedgerEntry => ({
  id: `ple-${++ledgerCounter}`,
  type,
  quantity,
  balanceLabel,
  note,
  createdByName,
  createdAt,
});

const balance = (
  id: ID,
  label: string,
  total: number,
  used: number,
  reserved = 0,
  creditType: PatientPackageBalance['creditType'] = 'SESSIONS'
): PatientPackageBalance => ({ id, creditType, total, used, reserved, label });

interface Seed {
  id: ID;
  patientId: ID;
  packageId: ID | null;
  branchId: ID;
  name?: string;
  source?: PatientPackageDetail['source'];
  offerId?: ID | null;
  basePrice?: Money;
  pricePaid?: Money;
  purchasedAt: string;
  expiresAt: string;
  status: PatientPackageDetail['status'];
  paymentStatus: PatientPackageDetail['paymentStatus'];
  paidAt: string | null;
  terms?: string | null;
  balances: PatientPackageBalance[];
  /** Oldest first here; reversed into newest-first. */
  ledger: PatientPackageLedgerEntry[];
}

const build = (seed: Seed): PatientPackageDetail => {
  const pkg = packages.find((p) => p.id === seed.packageId);
  return {
    id: seed.id,
    patientId: seed.patientId,
    patientName: findPatient(seed.patientId).fullName,
    packageId: seed.packageId,
    branchId: seed.branchId,
    branchName: findBranch(seed.branchId).name,
    name: seed.name ?? pkg?.name ?? '',
    source: seed.source ?? 'PURCHASE',
    offerId: seed.offerId ?? null,
    basePrice: seed.basePrice ?? pkg?.price ?? '0',
    pricePaid: seed.pricePaid ?? pkg?.price ?? '0',
    purchasedAt: seed.purchasedAt,
    expiresAt: seed.expiresAt,
    status: seed.status,
    paymentStatus: seed.paymentStatus,
    paidAt: seed.paidAt,
    terms: seed.terms !== undefined ? seed.terms : (pkg?.terms ?? null),
    balances: seed.balances,
    ledger: [...seed.ledger].reverse(),
  };
};

const LASER = 'جلسة ليزر إزالة الشعر';
const PHYSIO = 'جلسة علاج طبيعي';
const ASSESS = 'تقييم إصابة';
const CLEANING = 'تنظيف وتلميع الأسنان';
const DERM = 'كل خدمات الجلدية والليزر';
const BOTOX = 'حقن البوتوكس';

export const patientPackages: PatientPackageDetail[] = [
  // pt-1: laser package, 2 of 6 used, one held by an upcoming visit.
  build({
    id: 'ppk-1',
    patientId: 'pt-1',
    packageId: 'pkg-1',
    branchId: 'br-1',
    pricePaid: '3600',
    purchasedAt: at(-40, 12),
    expiresAt: day(140),
    status: 'ACTIVE',
    paymentStatus: 'PAID',
    paidAt: at(-40, 12, 10),
    offerId: 'off-1',
    balances: [balance('ppb-1', LASER, 6, 2, 1)],
    ledger: [
      entry('PURCHASE', 6, LASER, at(-40, 12), 'تم الشراء بعرض خصم الشتاء'),
      entry('RESERVE', -1, LASER, at(-30, 15)),
      entry('CONSUME', -1, LASER, at(-26, 11), 'الجلسة الأولى - منطقة الذراعين'),
      entry('RESERVE', -1, LASER, at(-12, 16)),
      entry('CONSUME', -1, LASER, at(-8, 13), null, 'د. منى عبد الرحمن'),
      entry('RESERVE', -1, LASER, at(-1, 18), 'حجز الجلسة القادمة'),
    ],
  }),
  // pt-1: gift sessions from the "buy a package get 2" offer.
  build({
    id: 'ppk-2',
    patientId: 'pt-1',
    packageId: null,
    branchId: 'br-1',
    name: 'جلستين ليزر هدية',
    source: 'OFFER',
    offerId: 'off-4',
    basePrice: '1800',
    pricePaid: '0',
    purchasedAt: at(-40, 12, 5),
    expiresAt: day(20),
    status: 'ACTIVE',
    paymentStatus: 'PAID',
    paidAt: at(-40, 12, 5),
    terms: 'هدية مع باقة الليزر، صالحة 60 يومًا ولا تُستبدل نقدًا.',
    balances: [balance('ppb-2', LASER, 2, 0)],
    ledger: [entry('PURCHASE', 2, LASER, at(-40, 12, 5), 'هدية عرض الباقة', null)],
  }),
  // pt-2: physio package, not paid yet, one session reserved.
  build({
    id: 'ppk-3',
    patientId: 'pt-2',
    packageId: 'pkg-2',
    branchId: 'br-2',
    purchasedAt: at(-5, 10),
    expiresAt: day(85),
    status: 'ACTIVE',
    paymentStatus: 'UNPAID',
    paidAt: null,
    balances: [balance('ppb-3', PHYSIO, 10, 0, 1), balance('ppb-4', ASSESS, 1, 1)],
    ledger: [
      entry('PURCHASE', 10, PHYSIO, at(-5, 10), 'الدفع عند أول جلسة', STAFF.manager),
      entry('PURCHASE', 1, ASSESS, at(-5, 10), null, STAFF.manager),
      entry('CONSUME', -1, ASSESS, at(-4, 12), 'إصابة في الركبة اليمنى', 'د. سارة الشريف'),
      entry('RESERVE', -1, PHYSIO, at(-2, 14)),
    ],
  }),
  // pt-4: yearly cleaning package.
  build({
    id: 'ppk-4',
    patientId: 'pt-4',
    packageId: 'pkg-3',
    branchId: 'br-1',
    purchasedAt: at(-120, 11),
    expiresAt: day(245),
    status: 'ACTIVE',
    paymentStatus: 'PAID',
    paidAt: at(-120, 11),
    balances: [balance('ppb-5', CLEANING, 3, 1, 1)],
    ledger: [
      entry('PURCHASE', 3, CLEANING, at(-120, 11)),
      entry('RESERVE', -1, CLEANING, at(-100, 12)),
      entry('RELEASE', 1, CLEANING, at(-98, 9), 'المريضة ألغت الموعد'),
      entry('RESERVE', -1, CLEANING, at(-70, 13)),
      entry('CONSUME', -1, CLEANING, at(-65, 17), null, 'د. كريم فؤاد'),
      entry('RESERVE', -1, CLEANING, at(-3, 10)),
    ],
  }),
  // pt-4: expired gift from the old cleaning offer.
  build({
    id: 'ppk-5',
    patientId: 'pt-4',
    packageId: null,
    branchId: 'br-1',
    name: 'جلسة تنظيف هدية',
    source: 'OFFER',
    offerId: 'off-11',
    basePrice: '600',
    pricePaid: '0',
    purchasedAt: at(-120, 11, 5),
    expiresAt: day(-30),
    status: 'EXPIRED',
    paymentStatus: 'PAID',
    paidAt: at(-120, 11, 5),
    terms: 'هدية مع باقة التنظيف، صالحة 90 يومًا.',
    balances: [balance('ppb-6', CLEANING, 1, 0)],
    ledger: [
      entry('PURCHASE', 1, CLEANING, at(-120, 11, 5), 'هدية عرض باقة التنظيف', null),
      entry('EXPIRE', -1, CLEANING, at(-29, 0), 'انتهت صلاحية الهدية', null),
    ],
  }),
  // pt-6: laser package fully used.
  build({
    id: 'ppk-6',
    patientId: 'pt-6',
    packageId: 'pkg-1',
    branchId: 'br-2',
    pricePaid: '4200',
    purchasedAt: at(-170, 13),
    expiresAt: day(10),
    status: 'USED_UP',
    paymentStatus: 'PAID',
    paidAt: at(-170, 13),
    balances: [balance('ppb-7', LASER, 6, 6)],
    ledger: [
      entry('PURCHASE', 6, LASER, at(-170, 13)),
      ...[-150, -120, -95, -70, -45, -20].map((offset, i) =>
        entry('CONSUME', -1, LASER, at(offset, 15), `الجلسة ${i + 1}`, 'د. هشام البنا')
      ),
    ],
  }),
  // pt-9: freshness package, cancelled.
  build({
    id: 'ppk-7',
    patientId: 'pt-9',
    packageId: 'pkg-4',
    branchId: 'br-3',
    purchasedAt: at(-60, 12),
    expiresAt: day(60),
    status: 'CANCELLED',
    paymentStatus: 'PAID',
    paidAt: at(-60, 12),
    balances: [balance('ppb-8', DERM, 5, 1), balance('ppb-9', BOTOX, 50, 0, 0, 'UNITS')],
    ledger: [
      entry('PURCHASE', 5, DERM, at(-60, 12)),
      entry('PURCHASE', 50, BOTOX, at(-60, 12)),
      entry('CONSUME', -1, DERM, at(-50, 14), 'تقشير بارد'),
      entry('CANCEL', -4, DERM, at(-40, 11), 'المريض سافر للخارج، تم رد المبلغ', STAFF.manager),
      entry('CANCEL', -50, BOTOX, at(-40, 11), null, STAFF.manager),
    ],
  }),
  // pt-12: physio package, extended and adjusted.
  build({
    id: 'ppk-8',
    patientId: 'pt-12',
    packageId: 'pkg-2',
    branchId: 'br-2',
    purchasedAt: at(-95, 10),
    expiresAt: day(25),
    status: 'ACTIVE',
    paymentStatus: 'PAID',
    paidAt: at(-95, 10),
    balances: [balance('ppb-10', PHYSIO, 12, 8, 1), balance('ppb-11', ASSESS, 1, 1)],
    ledger: [
      entry('PURCHASE', 10, PHYSIO, at(-95, 10)),
      entry('PURCHASE', 1, ASSESS, at(-95, 10)),
      entry('CONSUME', -1, ASSESS, at(-94, 12)),
      ...[-90, -80, -70, -60, -40, -30, -20, -10].map((offset) =>
        entry('CONSUME', -1, PHYSIO, at(offset, 16), null, 'د. سارة الشريف')
      ),
      entry('ADJUST', 2, PHYSIO, at(-35, 13), 'تعويض عن جلستين اتلغوا من العيادة', STAFF.manager),
      entry('EXTEND', 0, null, at(-5, 11), 'مد الصلاحية 30 يوم بسبب سفر المريضة', STAFF.manager),
      entry('RESERVE', -1, PHYSIO, at(-1, 9)),
    ],
  }),
  // pt-15: freshness package with botox units, before it was disabled.
  build({
    id: 'ppk-9',
    patientId: 'pt-15',
    packageId: 'pkg-4',
    branchId: 'br-2',
    pricePaid: '4500',
    purchasedAt: at(-30, 14),
    expiresAt: day(90),
    status: 'ACTIVE',
    paymentStatus: 'PAID',
    paidAt: at(-30, 14),
    balances: [balance('ppb-12', DERM, 5, 2), balance('ppb-13', BOTOX, 50, 20, 10, 'UNITS')],
    ledger: [
      entry('PURCHASE', 5, DERM, at(-30, 14)),
      entry('PURCHASE', 50, BOTOX, at(-30, 14)),
      entry('CONSUME', -1, DERM, at(-25, 12)),
      entry('CONSUME', -20, BOTOX, at(-25, 12, 30), 'الجبهة وحول العين', 'د. هشام البنا'),
      entry('CONSUME', -1, DERM, at(-10, 12)),
      entry('RESERVE', -10, BOTOX, at(-2, 15)),
    ],
  }),
  // pt-20: cleaning package, unpaid, nothing used yet.
  build({
    id: 'ppk-10',
    patientId: 'pt-20',
    packageId: 'pkg-3',
    branchId: 'br-1',
    purchasedAt: at(-1, 18),
    expiresAt: day(364),
    status: 'ACTIVE',
    paymentStatus: 'UNPAID',
    paidAt: null,
    balances: [balance('ppb-14', CLEANING, 3, 0)],
    ledger: [entry('PURCHASE', 3, CLEANING, at(-1, 18), 'هيدفع في الزيارة الجاية')],
  }),
];

export { STAFF };
