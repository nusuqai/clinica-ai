import { iconsListType } from '@/@types/mainTypes';
import { AppointmentTemplatePurpose, HistorySyncStatus } from '@/apis/@types/common';
import { WhatsappConnectionStatus } from '@/apis/services/whatsapp/types';
import { BadgeTone } from '@/components/shared/ui';

export const CONNECTION_STATUS_META: Record<
  WhatsappConnectionStatus,
  { label: string; tone: BadgeTone; icon: iconsListType }
> = {
  CONNECTED: { label: 'WA_STATUS_CONNECTED', tone: 'success', icon: 'circleCheck' },
  PENDING: { label: 'WA_STATUS_PENDING', tone: 'warning', icon: 'hourglass' },
  DISCONNECTED: { label: 'WA_STATUS_DISCONNECTED', tone: 'danger', icon: 'circleAlert' },
  UNLINKED: { label: 'WA_STATUS_UNLINKED', tone: 'neutral', icon: 'unlink' },
};

export const HISTORY_SYNC_STATUS_META: Record<
  HistorySyncStatus,
  { label: string; tone: BadgeTone }
> = {
  RUNNING: { label: 'WA_SYNC_STATUS_RUNNING', tone: 'info' },
  STOPPED: { label: 'WA_SYNC_STATUS_STOPPED', tone: 'warning' },
  COMPLETED: { label: 'WA_SYNC_STATUS_COMPLETED', tone: 'success' },
  FAILED: { label: 'WA_SYNC_STATUS_FAILED', tone: 'danger' },
};

export type TimingUnit = 'MINUTES' | 'HOURS' | 'DAYS';

export interface PurposeMeta {
  title: string;
  description: string;
  icon: iconsListType;
  /** Which template field stores the timing. */
  field: 'leadMinutes' | 'delayMinutes';
  unit: TimingUnit;
  /** Translation key of the timing input label. */
  timingLabel: string;
  /** Smallest accepted value in `unit`. */
  min: number;
  defaultValue: number;
}

export const PURPOSE_META: Record<AppointmentTemplatePurpose, PurposeMeta> = {
  CONFIRM_REMINDER: {
    title: 'WA_PURPOSE_CONFIRM_REMINDER',
    description: 'WA_PURPOSE_CONFIRM_REMINDER_HINT',
    icon: 'calendarCheck',
    field: 'leadMinutes',
    unit: 'HOURS',
    timingLabel: 'WA_TIMING_HOURS_BEFORE',
    min: 1,
    defaultValue: 24,
  },
  FEEDBACK_REQUEST: {
    title: 'WA_PURPOSE_FEEDBACK_REQUEST',
    description: 'WA_PURPOSE_FEEDBACK_REQUEST_HINT',
    icon: 'star',
    field: 'delayMinutes',
    unit: 'MINUTES',
    timingLabel: 'WA_TIMING_MINUTES_AFTER',
    min: 0,
    defaultValue: 60,
  },
  FOLLOWUP_REMINDER: {
    title: 'WA_PURPOSE_FOLLOWUP_REMINDER',
    description: 'WA_PURPOSE_FOLLOWUP_REMINDER_HINT',
    icon: 'calendarDays',
    field: 'leadMinutes',
    unit: 'DAYS',
    timingLabel: 'WA_TIMING_DAYS_BEFORE',
    min: 1,
    defaultValue: 1,
  },
  OPERATION_REMINDER: {
    title: 'WA_PURPOSE_OPERATION_REMINDER',
    description: 'WA_PURPOSE_OPERATION_REMINDER_HINT',
    icon: 'syringe',
    field: 'leadMinutes',
    unit: 'HOURS',
    timingLabel: 'WA_TIMING_HOURS_BEFORE',
    min: 1,
    defaultValue: 24,
  },
  OPERATION_FOLLOWUP: {
    title: 'WA_PURPOSE_OPERATION_FOLLOWUP',
    description: 'WA_PURPOSE_OPERATION_FOLLOWUP_HINT',
    icon: 'heartPulse',
    field: 'delayMinutes',
    unit: 'HOURS',
    timingLabel: 'WA_TIMING_HOURS_AFTER_DONE',
    min: 0,
    defaultValue: 24,
  },
};

export const UNIT_MINUTES: Record<TimingUnit, number> = { MINUTES: 1, HOURS: 60, DAYS: 1440 };

export const UNIT_LABELS: Record<TimingUnit, string> = {
  MINUTES: 'WA_UNIT_MINUTES',
  HOURS: 'WA_UNIT_HOURS',
  DAYS: 'WA_UNIT_DAYS',
};

/** Digits only, for comparing typed phone numbers. */
export const digitsOnly = (value: string | null | undefined) => (value ?? '').replace(/\D/g, '');

/** Poll interval for link status and history sync while the screen is focused. */
export const POLL_INTERVAL_MS = 3000;
