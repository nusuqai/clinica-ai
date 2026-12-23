import { t } from 'i18next';
import { Money } from '@/apis/@types/common';
import { formatDate, formatTime } from '@/utils/format';

/** Price minus what was paid; null when no price was agreed. */
export const getRemaining = (price: Money | null, paidTotal: Money): number | null => {
  if (price === null || price === undefined || price === '') return null;
  return Math.max(Number(price) - Number(paidTotal || 0), 0);
};

/** "Branch name" or "Hospital name (outside)". */
export const getPlaceLabel = (place: {
  branchName: string | null;
  hospitalName: string | null;
}): string | null => {
  if (place.hospitalName) return `${place.hospitalName} · ${t('OPS_PLACE_OUTSIDE_SHORT')}`;
  return place.branchName;
};

/** "Wed 23 Dec · 10:00 AM", or the "not scheduled" label. */
export const getScheduleLabel = (date: string | null, time: string | null): string => {
  if (!date) return t('OPS_NOT_SCHEDULED');
  return time ? `${formatDate(date, 'ddd D MMM YYYY')} · ${formatTime(time)}` : formatDate(date);
};
