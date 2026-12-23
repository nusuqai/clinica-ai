import { ID, StaffEvent } from '@/apis/@types/common';

/** Where an alert-template variable takes its value from. */
export type AlertVariableSource =
  'MEMBER_NAME' | 'EVENT_TITLE' | 'EVENT_DETAILS' | 'PATIENT_NAME' | 'CLINIC_NAME' | 'LINK';

/** One `{{n}}` variable of the alert template. */
export interface AlertVariable {
  /** Template variable, e.g. "1" for `{{1}}`. */
  variable: string;
  source: AlertVariableSource;
}

/** Team assistant settings (StaffAssistantSettings). */
export interface StaffAssistantSettings {
  enabled: boolean;
  /** Alerts are grouped and sent every N minutes (1–30). */
  batchMinutes: number;
  /** Approved template used to reach members from the official number. */
  alertTemplateName: string | null;
  alertTemplateLanguage: string | null;
  alertVariableMap: AlertVariable[];
}

export interface StaffAssistantMember {
  /** ClinicMember id. */
  memberId: ID;
  fullName: string;
  assistantEnabled: boolean;
  whatsappLinked: boolean;
  whatsappPhone: string | null;
}

/** Events routed to chosen members; personal events always go to the concerned member. */
export type RoutableStaffEvent = Exclude<
  StaffEvent,
  'COLLEAGUE_ESCALATION' | 'ASSIGNMENT' | 'REMINDER_DUE'
>;

export interface EventRecipients {
  event: RoutableStaffEvent;
  memberIds: ID[];
}

export interface StaffAssistantOverview {
  settings: StaffAssistantSettings;
  members: StaffAssistantMember[];
  eventRecipients: EventRecipients[];
}

export type UpdateStaffAssistantSettingsBody = Partial<StaffAssistantSettings>;
