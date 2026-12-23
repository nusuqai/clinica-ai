import { t } from 'i18next';
import { AppointmentListItem } from '@/apis/services/appointments/types';
import { AppointmentStatus } from '@/apis/@types/common';
import { iconsListType } from '@/@types/mainTypes';
import { formatTime, formatTimeRange } from '@/utils/format';

/** Status changes allowed from each status (the rest are final). */
export const STATUS_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ['CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED'],
  CONFIRMED: ['COMPLETED', 'NO_SHOW', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

/** Label key + icon of the action that moves an appointment to a status. */
export const STATUS_ACTIONS: Record<
  AppointmentStatus,
  { label: string; icon: iconsListType; isDestructive?: boolean }
> = {
  PENDING: { label: 'APPOINTMENT_STATUS_PENDING', icon: 'hourglass' },
  CONFIRMED: { label: 'APPT_ACTION_CONFIRM', icon: 'circleCheck' },
  COMPLETED: { label: 'APPT_ACTION_COMPLETE', icon: 'checkCheck' },
  NO_SHOW: { label: 'APPT_ACTION_NO_SHOW', icon: 'userRoundX' },
  CANCELLED: { label: 'APPT_ACTION_CANCEL', icon: 'calendarX', isDestructive: true },
};

/** Day/time edits are only possible while the visit is still open. */
export const isOpenStatus = (status: AppointmentStatus) =>
  status === 'PENDING' || status === 'CONFIRMED';

type TimeSource = Pick<AppointmentListItem, 'mode' | 'slot' | 'scheduledTime' | 'orderNumber'>;

/**
 * The visit's time as shown in lists: the slot range, the DAY_ONLY time, or
 * the queue number.
 */
export function getAppointmentTimeLabel({ mode, slot, scheduledTime, orderNumber }: TimeSource) {
  if (slot) return formatTimeRange(slot.startTime, slot.endTime);
  if (mode === 'DAY_ONLY') return scheduledTime ? formatTime(scheduledTime) : t('APPT_NO_TIME_SET');
  if (orderNumber) return t('APPT_QUEUE_NUMBER', { n: orderNumber });
  if (mode === 'ARRIVAL_BASED') return t('APPT_NUMBER_ON_ARRIVAL');
  return '';
}

/** Max upload size for an attachment (matches the web dashboard). */
export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;
