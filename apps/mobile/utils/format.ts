import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import i18n from 'i18next';
import { Money } from '@/apis/@types/common';

dayjs.extend(relativeTime);
dayjs.extend(customParseFormat);

/** Display helpers. All of them follow the active dayjs/i18n locale. */

/** "23 Dec 2026" / "٢٣ ديسمبر ٢٠٢٦" style date. */
export function formatDate(value: string | Date | null | undefined, format = 'D MMM YYYY') {
  if (!value) return '';
  return dayjs(value).format(format);
}

/** Weekday + date: "Wed, 23 Dec". */
export function formatDayDate(value: string | Date | null | undefined) {
  return formatDate(value, 'ddd D MMM');
}

/** "HH:mm" or an ISO datetime -> "3:30 PM" / "3:30 م". */
export function formatTime(value: string | Date | null | undefined) {
  if (!value) return '';
  const parsed =
    typeof value === 'string' && /^\d{1,2}:\d{2}$/.test(value)
      ? dayjs(value, 'HH:mm')
      : dayjs(value);
  return parsed.format('h:mm A');
}

/** "09:00 – 09:30" from two times. */
export function formatTimeRange(start?: string | null, end?: string | null) {
  if (!start) return '';
  return end ? `${formatTime(start)} – ${formatTime(end)}` : formatTime(start);
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return '';
  return `${formatDate(value)} · ${formatTime(value)}`;
}

/** "3 hours ago". */
export function formatRelative(value: string | Date | null | undefined) {
  if (!value) return '';
  return dayjs(value).fromNow();
}

/** Chat-list style: time today, weekday this week, date otherwise. */
export function formatShortStamp(value: string | Date | null | undefined) {
  if (!value) return '';
  const date = dayjs(value);
  if (date.isSame(dayjs(), 'day')) return formatTime(value);
  if (date.isAfter(dayjs().subtract(6, 'day'))) return date.format('ddd');
  return date.format('D/M/YY');
}

export function formatNumber(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === '') return '';
  const number = Number(value);
  if (Number.isNaN(number)) return String(value);
  return number.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

/** Money in EGP: "1,250 ج.م" / "1,250 EGP". */
export function formatMoney(value: Money | number | null | undefined) {
  if (value === null || value === undefined || value === '') return '';
  return `${formatNumber(value)} ${i18n.t('CURRENCY_SHORT')}`;
}

/** Minutes -> "1h 30m" style using translated units. */
export function formatDuration(minutes: number | null | undefined) {
  if (!minutes) return '';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts = [];
  if (hours) parts.push(`${hours} ${i18n.t('HOURS_SHORT')}`);
  if (rest) parts.push(`${rest} ${i18n.t('MINUTES_SHORT')}`);
  return parts.join(' ');
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
