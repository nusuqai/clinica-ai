import {
  AppointmentStatus,
  Attachment,
  AvailabilityMode,
  CreditType,
  DateString,
  ID,
  Money,
  PackagePaymentStatus,
  PreCheckStatus,
  PricingType,
  TimeString,
} from '@/apis/@types/common';
import { PaginationParams } from '@/apis/@types/general';

/** People and places embedded in appointment payloads. */
export interface AppointmentPatient {
  id: ID;
  fullName: string;
  phone: string | null;
}

export interface AppointmentDoctor {
  id: ID;
  fullName: string;
  specialtyName: string | null;
}

export interface AppointmentBranch {
  id: ID;
  name: string;
  address: string | null;
}

export interface AppointmentSlotTime {
  startTime: TimeString;
  endTime: TimeString;
}

/** Live queue state for ORDER_BASED / ARRIVAL_BASED days. */
export interface AppointmentQueueState {
  /** The order number being served now (null before the queue starts). */
  currentOrder: number | null;
  /** Expected time this patient is seen ("HH:MM"). */
  expectedTime: TimeString | null;
  estimatedWaitMin: number | null;
}

/** One row in the appointments lists (admin board, doctor tab, patient file). */
export interface AppointmentListItem {
  id: ID;
  status: AppointmentStatus;
  mode: AvailabilityMode;
  patient: AppointmentPatient;
  doctor: AppointmentDoctor;
  branch: { id: ID; name: string } | null;
  /** The visit day ("YYYY-MM-DD"). */
  bookingDate: DateString | null;
  slot: AppointmentSlotTime | null;
  /** DAY_ONLY: optional time set by the clinic ("HH:MM"). */
  scheduledTime: TimeString | null;
  /** ORDER_BASED / ARRIVAL_BASED: the patient's number in the queue. */
  orderNumber: number | null;
  patientNotes: string | null;
  doctorNotes: string | null;
  cancellationReason: string | null;
  createdAt: DateString;
}

export interface GetAppointmentsParams extends PaginationParams {
  status?: AppointmentStatus;
  /** Patient name or phone. */
  search?: string;
  doctorId?: ID;
  branchId?: ID;
  /** "YYYY-MM-DD". */
  date?: string;
  patientId?: ID;
}

/** Same filters as the list, without the status (counts are per status). */
export type GetAppointmentCountsParams = Omit<
  GetAppointmentsParams,
  'status' | 'page' | 'page_size'
>;

export type AppointmentStatusCounts = Record<AppointmentStatus, number> & { total: number };

/** One service line of an appointment. */
export interface AppointmentItem {
  id: ID;
  serviceId: ID;
  serviceName: string;
  doctorId: ID | null;
  quantity: number;
  basePrice: Money | null;
  offerId: ID | null;
  offerLabel: string | null;
  discount: Money | null;
  unitPrice: Money | null;
  total: Money | null;
  durationMin: number;
  patientPackageId: ID | null;
  /** Package name when the line is paid from a package. */
  packageName: string | null;
  balanceId: ID | null;
  finalQuantity: number | null;
  finalTotal: Money | null;
  /** Units used beyond the package balance (recorded, not charged). */
  uncoveredQuantity: number | null;
  isPreCheck: boolean;
  preCheckStatus: PreCheckStatus | null;
  preCheckNote: string | null;
  pricingType: PricingType;
  unitLabel: string | null;
}

export interface AppointmentFeedback {
  rating: number | null;
  comment: string | null;
  createdAt: DateString;
}

export interface AppointmentDetail {
  id: ID;
  status: AppointmentStatus;
  mode: AvailabilityMode;
  branchId: ID | null;
  patientId: ID;
  doctorId: ID;
  slotId: ID | null;
  ruleId: ID | null;
  queueId: ID | null;
  bookingDate: DateString | null;
  orderNumber: number | null;
  estimatedDurationMin: number | null;
  /** ARRIVAL_BASED: set at check-in (the number is given then). */
  arrivedAt: DateString | null;
  scheduledTime: TimeString | null;
  skippedAt: DateString | null;
  patientNotes: string | null;
  doctorNotes: string | null;
  cancelledAt: DateString | null;
  cancellationReason: string | null;
  confirmedAt: DateString | null;
  completedAt: DateString | null;
  totalDurationMin: number | null;
  estimatedTotal: Money | null;
  finalTotal: Money | null;
  createdAt: DateString;
  patient: AppointmentPatient;
  doctor: AppointmentDoctor;
  branch: AppointmentBranch | null;
  slot: AppointmentSlotTime | null;
  queue: AppointmentQueueState | null;
  items: AppointmentItem[];
  attachments: Attachment[];
  feedback: AppointmentFeedback | null;
}

export interface UpdateAppointmentStatusBody {
  status: AppointmentStatus;
  cancellationReason?: string;
}

/* ─── Booking ─────────────────────────────────────────────────────────────── */

export interface AvailabilityParams {
  doctorId: ID;
  branchId?: ID;
  /** "YYYY-MM-DD". */
  date: string;
  serviceIds?: ID[];
}

export interface AvailabilityDaysParams {
  doctorId: ID;
  branchId?: ID;
  /** "YYYY-MM-DD", inclusive. */
  from: string;
  to: string;
  serviceIds?: ID[];
}

/** One bookable day in the picker strip. */
export interface AvailableDay {
  date: string;
  mode: AvailabilityMode;
  /** Every slot / queue place is taken. */
  isFull: boolean;
}

export interface AvailabilitySlot {
  id: ID;
  startTime: TimeString;
  endTime: TimeString;
  isAvailable: boolean;
}

/** Queue info for ORDER_BASED / ARRIVAL_BASED days. */
export interface AvailabilityQueue {
  /** The number the new booking would get (ORDER_BASED). */
  nextOrder: number | null;
  bookedCount: number;
  /** Null when uncapped. */
  capacity: number | null;
  /** When the day starts ("HH:MM"). */
  startTime: TimeString | null;
  endTime: TimeString | null;
  /** Expected time for the next number. */
  expectedTime: TimeString | null;
}

export interface DayAvailability {
  date: string;
  mode: AvailabilityMode;
  ruleId: ID | null;
  isAvailable: boolean;
  /** Why the day can't be booked (closed, full...), already translated by the backend. */
  unavailableReason: string | null;
  /** SLOT_BASED only. */
  slots: AvailabilitySlot[];
  /** ORDER_BASED / ARRIVAL_BASED only. */
  queue: AvailabilityQueue | null;
  /** DAY_ONLY: working hours of the day, as a guide. */
  dayStart: TimeString | null;
  dayEnd: TimeString | null;
}

export interface BookingItemBody {
  serviceId: ID;
  /** PER_UNIT / TIERED only (estimated units); everything else is 1. */
  quantity?: number;
}

export interface CreateAppointmentBody {
  /** An existing patient, or `newPatient`. */
  patientId?: ID;
  newPatient?: { fullName: string; phone: string };
  doctorId: ID;
  branchId?: ID;
  /** "YYYY-MM-DD". */
  date: string;
  /** SLOT_BASED. */
  slotId?: ID;
  ruleId?: ID;
  /** DAY_ONLY: optional time ("HH:MM"). */
  scheduledTime?: TimeString;
  items: BookingItemBody[];
  patientNotes?: string;
}

/* ─── Detail edits ────────────────────────────────────────────────────────── */

export interface MoveAppointmentBody {
  /** New day ("YYYY-MM-DD"). */
  date: string;
}

export interface RenameAttachmentBody {
  fileName: string;
}

/* ─── Complete visit ──────────────────────────────────────────────────────── */

/** Which value the line needs at completion. */
export type CompletionLineInput = 'none' | 'quantity' | 'price' | 'units';

export interface CompletionLinePackage {
  id: ID;
  name: string;
  creditType: CreditType;
  /** Credit free for this line (its own reservation included). */
  available: number;
  paymentStatus: PackagePaymentStatus;
}

export interface CompletionLine {
  itemId: ID;
  serviceId: ID;
  serviceName: string;
  pricingType: PricingType;
  unitLabel: string | null;
  /** AFTER_SERVICE / STARTING_FROM: the expected range (a guide, not enforced). */
  priceMin: Money | null;
  priceMax: Money | null;
  quantity: number;
  unitPrice: Money | null;
  total: Money | null;
  offerLabel: string | null;
  input: CompletionLineInput;
  /** This line is the pre-check (e.g. كشف) for another line. */
  isPreCheck: boolean;
  /** Needs the doctor's approve/decline decision. */
  needsDecision: boolean;
  package: CompletionLinePackage | null;
}

/** A service that can be added on the spot, with the patient's usable packages for it. */
export interface AddableService {
  id: ID;
  name: string;
  pricingType: PricingType;
  unitLabel: string | null;
  priceMin: Money | null;
  priceMax: Money | null;
  packages: { patientPackageId: ID; name: string; creditType: CreditType; available: number }[];
}

export interface CompletionDraft {
  appointmentId: ID;
  patientName: string;
  doctorName: string;
  status: AppointmentStatus;
  lines: CompletionLine[];
  addable: AddableService[];
  /** Unpaid packages this visit draws on (can be marked paid here). */
  unpaidPackages: { id: ID; name: string; pricePaid: Money }[];
}

export interface CompleteVisitLineBody {
  itemId: ID;
  remove?: boolean;
  finalQuantity?: number | null;
  finalPrice?: number | null;
  preCheckDecision?: 'APPROVED' | 'DECLINED' | null;
  preCheckNote?: string | null;
}

export interface CompleteVisitAddBody {
  serviceId: ID;
  patientPackageId?: ID | null;
  quantity?: number | null;
  finalQuantity?: number | null;
  finalPrice?: number | null;
}

export interface CompleteVisitBody {
  lines: CompleteVisitLineBody[];
  add: CompleteVisitAddBody[];
  /** Unpaid package ids whose price was collected now. */
  confirmPaymentFor: ID[];
}

export interface CompleteVisitResponse {
  appointment: AppointmentDetail;
  /** Offer reward sessions were added to the patient's balance. */
  rewardsGranted: boolean;
}
