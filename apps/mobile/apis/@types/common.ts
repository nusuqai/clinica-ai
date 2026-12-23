/**
 * Shared transport types and enums, mirroring `prisma/schema.prisma`.
 * Feature contracts in `apis/@types/<feature>.ts` build on these.
 *
 * Conventions:
 * - ids are uuid strings
 * - dates are ISO strings (`DateString`), times are "HH:MM" (`TimeString`)
 * - money (Prisma Decimal) arrives as a string to keep precision (`Money`)
 */

export type ID = string;
export type DateString = string;
export type TimeString = string;
export type Money = string;

export interface IdName {
  id: ID;
  name: string;
}

export type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN' | 'STAFF';
export type StaffRole = Exclude<Role, 'PATIENT'>;

export type DayOfWeek = 'SUN' | 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT';
export const DAYS_OF_WEEK: DayOfWeek[] = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI'];

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';
export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
];

export type Channel = 'WEB' | 'WHATSAPP';
export type SenderType = 'USER' | 'ADMIN' | 'AGENT';
export type PhoneType = 'LANDLINE' | 'MOBILE' | 'WHATSAPP';
export type DoctorTitle =
  'DOCTOR' | 'SPECIALIST' | 'CONSULTANT' | 'NURSE' | 'TECHNICIAN' | 'SPECIALIST_THERAPIST';
export type DoctorSex = 'MALE' | 'FEMALE';
export type ProcedureKind = 'EXAMINATION' | 'LAB' | 'IMAGING' | 'SURGERY' | 'THERAPY' | 'OTHER';
export type SocialPlatform =
  'FACEBOOK' | 'INSTAGRAM' | 'X' | 'TIKTOK' | 'YOUTUBE' | 'WEBSITE' | 'OTHER';
export type ClinicKind = 'CENTER' | 'SOLO_DOCTOR';
export type ServiceKind =
  'CONSULTATION' | 'FOLLOW_UP' | 'PROCEDURE' | 'SESSION' | 'TEST' | 'OPERATION';
export type PricingType =
  'FIXED' | 'PER_UNIT' | 'STARTING_FROM' | 'TIERED' | 'AFTER_SERVICE' | 'FREE';
export type AvailabilityMode = 'SLOT_BASED' | 'ORDER_BASED' | 'ARRIVAL_BASED' | 'DAY_ONLY';
export type QueueCapType = 'NONE' | 'PATIENTS' | 'MINUTES';
export type PreCheckStatus = 'PENDING' | 'APPROVED' | 'DECLINED';
export type CreditType = 'UNITS' | 'SESSIONS';
export type PatientPackageStatus = 'ACTIVE' | 'USED_UP' | 'EXPIRED' | 'CANCELLED';
export type PackagePaymentStatus = 'UNPAID' | 'PAID';
export type PatientPackageSource = 'PURCHASE' | 'OFFER';
export type PackageLedgerType =
  'PURCHASE' | 'RESERVE' | 'RELEASE' | 'CONSUME' | 'ADJUST' | 'EXTEND' | 'EXPIRE' | 'CANCEL';
export type OfferType =
  'PERCENT_OFF' | 'AMOUNT_OFF' | 'FIXED_PRICE' | 'BUY_X_GET_Y' | 'BONUS_UNITS';
export type OfferStatus = 'ACTIVE' | 'SCHEDULED' | 'PAUSED' | 'EXPIRED';
export type WhatsappProvider = 'META_CLOUD' | 'EVOLUTION';
export type HistorySyncStatus = 'RUNNING' | 'STOPPED' | 'COMPLETED' | 'FAILED';
export type MessageDelivery = 'QUEUED' | 'SENT' | 'FAILED';
export type HealthQuestionType = 'TEXT' | 'NUMBER' | 'SELECT' | 'BOOLEAN';
export type HealthQuestionAudience = 'PATIENT' | 'STAFF';
export type HealthAnswerSource = 'PATIENT' | 'STAFF' | 'AGENT';
export type NoteVisibility = 'PRIVATE' | 'CLINIC';
export type AppointmentTemplatePurpose =
  | 'CONFIRM_REMINDER'
  | 'FEEDBACK_REQUEST'
  | 'FOLLOWUP_REMINDER'
  | 'OPERATION_REMINDER'
  | 'OPERATION_FOLLOWUP';
export type StaffEvent =
  | 'AI_ESCALATION'
  | 'COLLEAGUE_ESCALATION'
  | 'ASSIGNMENT'
  | 'REMINDER_DUE'
  | 'NEW_BOOKING'
  | 'PATIENT_CANCELLED'
  | 'UNITS_LOW'
  | 'UNITS_OUT'
  | 'DAILY_REPORT'
  | 'OPERATION_REQUEST';
export type DataReportCoverage = 'TODAY' | 'YESTERDAY';
export type OperationStatus =
  'REQUESTED' | 'PREPARING' | 'SCHEDULED' | 'DONE' | 'CLOSED' | 'CANCELLED';
export type OperationSource = 'PATIENT_AI' | 'STAFF';
export type PaymentMethod = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'WALLET' | 'INSURANCE';
export type AttachmentKind = 'image' | 'pdf' | 'document';

/** A file attached to an appointment, an operation or a treatment record. */
export interface Attachment {
  id: ID;
  fileName: string;
  contentType: string;
  size: number;
  kind: AttachmentKind;
  /** Short-lived signed URL to open or download the file. */
  url: string;
  createdAt: DateString;
}

/** A phone row as used by clinics and branches. */
export interface PhoneEntry {
  id?: ID;
  type: PhoneType;
  number: string;
  label?: string | null;
  isPrimary: boolean;
}

/** Body for uploading a file picked on the device (sent as multipart/form-data). */
export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}
