import { t } from 'i18next';
import { PatientPackageBalance } from '@/apis/services/patientPackages/types';

export const remainingOf = (balance: PatientPackageBalance) =>
  Math.max(0, balance.total - balance.used);

/** "متبقٍ 7 من 10 جلسة · 1 محجوزة لمواعيد قادمة". */
export function balanceSummary(balance: PatientPackageBalance): string {
  const unit = t(balance.creditType === 'SESSIONS' ? 'PP_UNIT_SESSION' : 'PP_UNIT_UNIT');
  const base = t('PP_REMAINING_OF', {
    remaining: remainingOf(balance),
    total: balance.total,
    unit,
  });
  return balance.reserved > 0
    ? `${base} · ${t('PP_RESERVED_COUNT', { count: balance.reserved })}`
    : base;
}
