import { iconsListType } from '@/@types/mainTypes';
import { OperationStatus, PaymentMethod } from '@/apis/@types/common';
import { OperationListFilter, OperationMessageKind } from '@/apis/services/operations/types';

/** List tabs: open cases first (default), one per status, then everything. */
export const LIST_FILTERS: { value: OperationListFilter; label: string }[] = [
  { value: 'OPEN', label: 'OPS_FILTER_OPEN' },
  { value: 'REQUESTED', label: 'OPERATION_STATUS_REQUESTED' },
  { value: 'PREPARING', label: 'OPERATION_STATUS_PREPARING' },
  { value: 'SCHEDULED', label: 'OPERATION_STATUS_SCHEDULED' },
  { value: 'DONE', label: 'OPERATION_STATUS_DONE' },
  { value: 'CLOSED', label: 'OPERATION_STATUS_CLOSED' },
  { value: 'CANCELLED', label: 'OPERATION_STATUS_CANCELLED' },
  { value: 'ALL', label: 'ALL' },
];

/** A status move offered on the case screen. "SCHEDULE" opens the scheduling form instead. */
export interface StatusAction {
  key: string;
  /** Translation key. */
  label: string;
  icon: iconsListType;
  target: OperationStatus | 'SCHEDULE';
  variant: 'primary' | 'outlined' | 'destructive';
}

const CANCEL_ACTION: StatusAction = {
  key: 'cancel',
  label: 'OPS_ACTION_CANCEL',
  icon: 'circleX',
  target: 'CANCELLED',
  variant: 'destructive',
};

/** Allowed transitions per status (mirrors the web dashboard). */
export const STATUS_ACTIONS: Record<OperationStatus, StatusAction[]> = {
  REQUESTED: [
    {
      key: 'prepare',
      label: 'OPS_ACTION_START_PREPARING',
      icon: 'play',
      target: 'PREPARING',
      variant: 'primary',
    },
    CANCEL_ACTION,
  ],
  PREPARING: [
    {
      key: 'schedule',
      label: 'OPS_ACTION_SCHEDULE',
      icon: 'calendarPlus',
      target: 'SCHEDULE',
      variant: 'primary',
    },
    CANCEL_ACTION,
  ],
  SCHEDULED: [
    {
      key: 'done',
      label: 'OPS_ACTION_DONE',
      icon: 'circleCheck',
      target: 'DONE',
      variant: 'primary',
    },
    {
      key: 'reschedule',
      label: 'OPS_ACTION_RESCHEDULE',
      icon: 'calendarDays',
      target: 'SCHEDULE',
      variant: 'outlined',
    },
    {
      key: 'postpone',
      label: 'OPS_ACTION_POSTPONE',
      icon: 'pause',
      target: 'PREPARING',
      variant: 'outlined',
    },
    CANCEL_ACTION,
  ],
  DONE: [
    {
      key: 'close',
      label: 'OPS_ACTION_CLOSE',
      icon: 'archive',
      target: 'CLOSED',
      variant: 'primary',
    },
  ],
  CLOSED: [
    {
      key: 'reopen-followup',
      label: 'OPS_ACTION_REOPEN_FOLLOWUP',
      icon: 'undo2',
      target: 'DONE',
      variant: 'outlined',
    },
  ],
  CANCELLED: [
    {
      key: 'reopen',
      label: 'OPS_ACTION_REOPEN',
      icon: 'undo2',
      target: 'PREPARING',
      variant: 'outlined',
    },
  ],
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'OPS_PAYMENT_CASH',
  CARD: 'OPS_PAYMENT_CARD',
  BANK_TRANSFER: 'OPS_PAYMENT_BANK_TRANSFER',
  WALLET: 'OPS_PAYMENT_WALLET',
  INSURANCE: 'OPS_PAYMENT_INSURANCE',
};

export const MESSAGE_KINDS: { key: OperationMessageKind; label: string; icon: iconsListType }[] = [
  { key: 'DETAILS', label: 'OPS_MESSAGE_DETAILS', icon: 'fileText' },
  { key: 'PREOP', label: 'OPS_MESSAGE_PREOP', icon: 'clipboardList' },
  { key: 'POSTOP', label: 'OPS_MESSAGE_POSTOP', icon: 'heartPulse' },
  { key: 'CUSTOM', label: 'OPS_MESSAGE_CUSTOM', icon: 'pencil' },
];

/** Place choice in the forms. */
export type OperationPlaceType = 'BRANCH' | 'HOSPITAL';

export const PLACE_OPTIONS: { value: OperationPlaceType; label: string }[] = [
  { value: 'BRANCH', label: 'OPS_PLACE_BRANCH' },
  { value: 'HOSPITAL', label: 'OPS_PLACE_HOSPITAL' },
];

/** Option value for "another operation" (not in the services list). */
export const OTHER_SERVICE = 'OTHER';
