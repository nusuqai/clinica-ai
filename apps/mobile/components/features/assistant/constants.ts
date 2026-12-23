import { iconsListType } from '@/@types/mainTypes';
import { AlertVariableSource, RoutableStaffEvent } from '@/apis/services/assistant/types';
import { StaffEvent } from '@/apis/@types/common';

export const BATCH_MINUTES_MIN = 1;
export const BATCH_MINUTES_MAX = 30;

/** Clinic events the admin routes to chosen members. */
export const ROUTABLE_EVENTS: { event: RoutableStaffEvent; label: string; icon: iconsListType }[] =
  [
    { event: 'AI_ESCALATION', label: 'ASSISTANT_EVENT_AI_ESCALATION', icon: 'circleAlert' },
    { event: 'NEW_BOOKING', label: 'ASSISTANT_EVENT_NEW_BOOKING', icon: 'calendarPlus' },
    { event: 'PATIENT_CANCELLED', label: 'ASSISTANT_EVENT_PATIENT_CANCELLED', icon: 'calendarX' },
    { event: 'UNITS_LOW', label: 'ASSISTANT_EVENT_UNITS_LOW', icon: 'hourglass' },
    { event: 'UNITS_OUT', label: 'ASSISTANT_EVENT_UNITS_OUT', icon: 'ban' },
    { event: 'OPERATION_REQUEST', label: 'ASSISTANT_EVENT_OPERATION_REQUEST', icon: 'syringe' },
    { event: 'DAILY_REPORT', label: 'ASSISTANT_EVENT_DAILY_REPORT', icon: 'chartColumn' },
  ];

/** Events that always reach the person they concern; nothing to configure. */
export const PERSONAL_EVENTS: {
  event: StaffEvent;
  label: string;
  description: string;
  icon: iconsListType;
}[] = [
  {
    event: 'COLLEAGUE_ESCALATION',
    label: 'ASSISTANT_EVENT_COLLEAGUE_ESCALATION',
    description: 'ASSISTANT_EVENT_COLLEAGUE_ESCALATION_DESCRIPTION',
    icon: 'flag',
  },
  {
    event: 'ASSIGNMENT',
    label: 'ASSISTANT_EVENT_ASSIGNMENT',
    description: 'ASSISTANT_EVENT_ASSIGNMENT_DESCRIPTION',
    icon: 'userCheck',
  },
  {
    event: 'REMINDER_DUE',
    label: 'ASSISTANT_EVENT_REMINDER_DUE',
    description: 'ASSISTANT_EVENT_REMINDER_DUE_DESCRIPTION',
    icon: 'alarmClock',
  },
];

export const VARIABLE_SOURCES: { value: AlertVariableSource; label: string }[] = [
  { value: 'MEMBER_NAME', label: 'ASSISTANT_VAR_MEMBER_NAME' },
  { value: 'EVENT_TITLE', label: 'ASSISTANT_VAR_EVENT_TITLE' },
  { value: 'EVENT_DETAILS', label: 'ASSISTANT_VAR_EVENT_DETAILS' },
  { value: 'PATIENT_NAME', label: 'ASSISTANT_VAR_PATIENT_NAME' },
  { value: 'CLINIC_NAME', label: 'ASSISTANT_VAR_CLINIC_NAME' },
  { value: 'LINK', label: 'ASSISTANT_VAR_LINK' },
];

/** WhatsApp template language codes. */
export const TEMPLATE_LANGUAGES: { value: string; label: string }[] = [
  { value: 'ar', label: 'ASSISTANT_LANG_AR' },
  { value: 'en', label: 'ASSISTANT_LANG_EN' },
  { value: 'en_US', label: 'ASSISTANT_LANG_EN_US' },
];

export const isRoutableEvent = (value: string | undefined): value is RoutableStaffEvent =>
  ROUTABLE_EVENTS.some((item) => item.event === value);
