import { BadgeTone } from '@/components/shared/ui/Badge/types';
import { AppointmentStatus, OperationStatus } from '@/apis/@types/common';

/** Label key + badge tone for statuses that several features display. */
export interface StatusMeta {
  label: string;
  tone: BadgeTone;
}

export const APPOINTMENT_STATUS_META: Record<AppointmentStatus, StatusMeta> = {
  PENDING: { label: 'APPOINTMENT_STATUS_PENDING', tone: 'warning' },
  CONFIRMED: { label: 'APPOINTMENT_STATUS_CONFIRMED', tone: 'info' },
  COMPLETED: { label: 'APPOINTMENT_STATUS_COMPLETED', tone: 'success' },
  CANCELLED: { label: 'APPOINTMENT_STATUS_CANCELLED', tone: 'danger' },
  NO_SHOW: { label: 'APPOINTMENT_STATUS_NO_SHOW', tone: 'neutral' },
};

export const OPERATION_STATUS_META: Record<OperationStatus, StatusMeta> = {
  REQUESTED: { label: 'OPERATION_STATUS_REQUESTED', tone: 'warning' },
  PREPARING: { label: 'OPERATION_STATUS_PREPARING', tone: 'info' },
  SCHEDULED: { label: 'OPERATION_STATUS_SCHEDULED', tone: 'primary' },
  DONE: { label: 'OPERATION_STATUS_DONE', tone: 'success' },
  CLOSED: { label: 'OPERATION_STATUS_CLOSED', tone: 'neutral' },
  CANCELLED: { label: 'OPERATION_STATUS_CANCELLED', tone: 'danger' },
};
