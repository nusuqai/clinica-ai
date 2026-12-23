import {
  PackageLedgerType,
  PackagePaymentStatus,
  PatientPackageStatus,
} from '@/apis/@types/common';
import { BadgeTone } from '@/components/shared/ui';

export const PP_STATUS_META: Record<PatientPackageStatus, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'PP_STATUS_ACTIVE', tone: 'success' },
  USED_UP: { label: 'PP_STATUS_USED_UP', tone: 'neutral' },
  EXPIRED: { label: 'PP_STATUS_EXPIRED', tone: 'warning' },
  CANCELLED: { label: 'PP_STATUS_CANCELLED', tone: 'danger' },
};

export const PP_PAYMENT_META: Record<PackagePaymentStatus, { label: string; tone: BadgeTone }> = {
  UNPAID: { label: 'PP_PAYMENT_UNPAID', tone: 'warning' },
  PAID: { label: 'PP_PAYMENT_PAID', tone: 'success' },
};

export const PP_LEDGER_TYPE_LABEL: Record<PackageLedgerType, string> = {
  PURCHASE: 'PP_LEDGER_PURCHASE',
  RESERVE: 'PP_LEDGER_RESERVE',
  RELEASE: 'PP_LEDGER_RELEASE',
  CONSUME: 'PP_LEDGER_CONSUME',
  ADJUST: 'PP_LEDGER_ADJUST',
  EXTEND: 'PP_LEDGER_EXTEND',
  EXPIRE: 'PP_LEDGER_EXPIRE',
  CANCEL: 'PP_LEDGER_CANCEL',
};

/** Packages that can no longer be used; listed behind a toggle. */
export const CLOSED_STATUSES: PatientPackageStatus[] = ['USED_UP', 'EXPIRED', 'CANCELLED'];
