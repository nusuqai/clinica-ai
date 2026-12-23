import {
  Attachment,
  DateString,
  ID,
  Money,
  OperationSource,
  OperationStatus,
  PaymentMethod,
  TimeString,
} from '@/apis/@types/common';
import { PaginationParams } from '@/apis/@types/general';

export interface OperationPatient {
  id: ID;
  fullName: string;
  phone: string | null;
}

/** One case in the operations list. */
export interface OperationListItem {
  id: ID;
  name: string;
  status: OperationStatus;
  source: OperationSource;
  patient: OperationPatient;
  doctorId: ID | null;
  doctorName: string | null;
  branchId: ID | null;
  branchName: string | null;
  hospitalName: string | null;
  scheduledDate: DateString | null;
  startTime: TimeString | null;
  price: Money | null;
  paidTotal: Money;
  checklistTotal: number;
  checklistDone: number;
  createdAt: DateString;
}

export interface OperationChecklistItem {
  id: ID;
  label: string;
  sortOrder: number;
  doneAt: DateString | null;
  doneByName: string | null;
}

export interface OperationPayment {
  id: ID;
  amount: Money;
  method: PaymentMethod | null;
  note: string | null;
  paidAt: DateString;
}

/** A line of the case history ("سجل الحالة"). */
export interface OperationEvent {
  id: ID;
  actorName: string | null;
  /** Machine type (STATUS_CHANGED, SCHEDULED, PAYMENT_ADDED, ...); `text` is the readable line. */
  type: string;
  text: string;
  createdAt: DateString;
}

export interface OperationDetail {
  id: ID;
  patientId: ID;
  patient: OperationPatient;
  serviceId: ID | null;
  name: string;
  status: OperationStatus;
  source: OperationSource;
  doctorId: ID | null;
  doctorName: string | null;
  branchId: ID | null;
  branchName: string | null;
  hospitalName: string | null;
  scheduledDate: DateString | null;
  startTime: TimeString | null;
  durationMin: number | null;
  /** Block the surgeon's appointment slots during the operation. */
  blockSchedule: boolean;
  anesthesia: string | null;
  price: Money | null;
  paidTotal: Money;
  consentSigned: boolean;
  preOpInstructions: string | null;
  postOpInstructions: string | null;
  /** What the patient asked for when the request came from the assistant. */
  requestNote: string | null;
  notes: string | null;
  coordinatorId: ID | null;
  coordinatorName: string | null;
  conversationId: ID | null;
  cancelReason: string | null;
  doneAt: DateString | null;
  createdAt: DateString;
  checklist: OperationChecklistItem[];
  payments: OperationPayment[];
  events: OperationEvent[];
  attachments: Attachment[];
}

/** List tabs: the open cases (not closed / cancelled), one status, or everything. */
export type OperationListFilter = 'OPEN' | 'ALL' | OperationStatus;

export interface GetOperationsParams extends PaginationParams {
  filter?: OperationListFilter;
  search?: string;
  /** Doctor view: only cases where the signed-in doctor is the surgeon. */
  timeframe?: 'UPCOMING' | 'PAST';
}

export type OperationCounts = Record<OperationListFilter, number>;

export interface CreateOperationBody {
  patientId: ID;
  /** OPERATION-kind service; omit with `name` for "another operation". */
  serviceId?: ID;
  name?: string;
  doctorId?: ID;
  branchId?: ID;
  hospitalName?: string;
  price?: Money;
  notes?: string;
}

/** Partial update ("تعديل البيانات" and the instructions). */
export interface UpdateOperationBody {
  name?: string;
  serviceId?: ID | null;
  doctorId?: ID | null;
  branchId?: ID | null;
  hospitalName?: string | null;
  durationMin?: number | null;
  anesthesia?: string | null;
  price?: Money | null;
  coordinatorId?: ID | null;
  consentSigned?: boolean;
  blockSchedule?: boolean;
  notes?: string | null;
  preOpInstructions?: string | null;
  postOpInstructions?: string | null;
}

export interface ChangeOperationStatusBody {
  status: OperationStatus;
  reason?: string;
}

export interface ScheduleOperationBody {
  scheduledDate: DateString;
  startTime: TimeString;
  durationMin: number;
}

/** Another booking of the same surgeon that overlaps the chosen time. */
export interface SurgeonConflict {
  kind: 'OPERATION' | 'APPOINTMENT';
  title: string;
  date: DateString;
  startTime: TimeString;
  endTime: TimeString | null;
}

export interface OperationConflictsParams extends ScheduleOperationBody {
  id: ID;
}

export type OperationMessageKind = 'DETAILS' | 'PREOP' | 'POSTOP' | 'CUSTOM';

export interface OperationMessagePreview {
  text: string;
}

export interface SendOperationMessageBody {
  kind: OperationMessageKind;
  text: string;
}

export interface AddOperationPaymentBody {
  amount: Money;
  method?: PaymentMethod;
  /** "YYYY-MM-DD"; defaults to today on the backend. */
  paidAt?: DateString;
  note?: string;
}
