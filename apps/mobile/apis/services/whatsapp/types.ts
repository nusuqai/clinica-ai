import {
  AppointmentTemplatePurpose,
  DateString,
  HistorySyncStatus,
  ID,
  WhatsappProvider,
} from '@/apis/@types/common';

// ---------------------------------------------------------------------------
// Automation (ClinicAppointmentTemplate)
// ---------------------------------------------------------------------------

export const APPOINTMENT_TEMPLATE_PURPOSES: AppointmentTemplatePurpose[] = [
  'CONFIRM_REMINDER',
  'FEEDBACK_REQUEST',
  'FOLLOWUP_REMINDER',
  'OPERATION_REMINDER',
  'OPERATION_FOLLOWUP',
];

/** The message sent automatically for one purpose. */
export interface AppointmentTemplate {
  id: ID;
  purpose: AppointmentTemplatePurpose;
  /** Approved Meta template name; null for free-text (WhatsApp Web) messages. */
  templateName: string | null;
  languageCode: string | null;
  /** Placeholder token per template variable, in order ({{1}} -> variableMap[0]). */
  variableMap: string[];
  /** Free text (WhatsApp Web) or the template body preview (official number). */
  bodyText: string;
  headerText: string | null;
  footerText: string | null;
  enabled: boolean;
  /** Minutes before the appointment/operation (reminders). */
  leadMinutes: number;
  /** Minutes after the visit / the operation is marked done (feedback, follow-up). */
  delayMinutes: number;
}

/** A placeholder the backend fills in, e.g. `{{patient_name}}`. */
export interface PlaceholderToken {
  token: string;
  /** Display label in the request language. */
  label: string;
}

export interface WhatsappAutomation {
  /** The clinic has a WhatsApp Web (EVOLUTION) number: free-text messages. */
  hasWebNumber: boolean;
  /** The clinic has an official (META_CLOUD) number: approved templates only. */
  hasOfficialNumber: boolean;
  placeholders: PlaceholderToken[];
  /** At most one per purpose. */
  templates: AppointmentTemplate[];
}

/** An approved Meta template that can be linked to a purpose. */
export interface ApprovedTemplate {
  name: string;
  languageCode: string;
  bodyText: string;
  headerText: string | null;
  footerText: string | null;
  /** Number of `{{n}}` variables in the body. */
  variableCount: number;
}

export interface SaveAppointmentTemplateBody {
  purpose: AppointmentTemplatePurpose;
  enabled: boolean;
  leadMinutes?: number;
  delayMinutes?: number;
  /** Free-text message (WhatsApp Web). */
  bodyText?: string;
  /** Official number: approved template + its variable mapping. */
  templateName?: string;
  languageCode?: string;
  variableMap?: string[];
}

// ---------------------------------------------------------------------------
// Numbers (WhatsappConfig)
// ---------------------------------------------------------------------------

export type WhatsappConnectionStatus = 'CONNECTED' | 'PENDING' | 'DISCONNECTED' | 'UNLINKED';

export interface HistorySync {
  status: HistorySyncStatus;
  totalChats: number;
  nextIndex: number;
  messagesImported: number;
  error: string | null;
  startedAt: DateString;
  finishedAt: DateString | null;
}

export interface WhatsappNumber {
  id: ID;
  provider: WhatsappProvider;
  isPrimary: boolean;
  /** Null when the number belongs to the whole clinic. */
  branchId: ID | null;
  branchName: string | null;
  phone: string | null;
  status: WhatsappConnectionStatus;
  unlinkedAt: DateString | null;
  historySync: HistorySync | null;
}

export interface CreateWhatsappNumberBody {
  /** Omit for a clinic-wide number. */
  branchId?: ID;
}

/** Live link state while scanning / entering the pairing code. */
export interface WhatsappConnectionState {
  status: WhatsappConnectionStatus;
  phone: string | null;
  /** `data:image/png;base64,...`; null once connected or before it is generated. */
  qrCode: string | null;
}

export interface PairingCodeBody {
  /** International format without "+"; optional. */
  phone?: string;
}

export interface PairingCodeResponse {
  /** 8 characters. */
  code: string;
}

// ---------------------------------------------------------------------------
// My WhatsApp (MemberWhatsappLink)
// ---------------------------------------------------------------------------

export interface MemberWhatsappLink {
  /** Linked phone; null when not linked. */
  phone: string | null;
  verifiedAt: DateString | null;
  /** Pending code to send to the clinic number. */
  linkCode: string | null;
  linkCodeExpiresAt: DateString | null;
  /** Clinic WhatsApp number the code is sent to (international, digits only). */
  clinicNumber: string | null;
}
