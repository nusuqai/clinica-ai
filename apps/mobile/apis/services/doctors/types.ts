import {
  AppointmentStatus,
  AvailabilityMode,
  DateString,
  DayOfWeek,
  DoctorSex,
  DoctorTitle,
  ID,
  IdName,
  Money,
  QueueCapType,
  TimeString,
} from '@/apis/@types/common';
import { PaginationParams } from '@/apis/@types/general';

/* ------------------------------------------------------------------ */
/* Doctors                                                             */
/* ------------------------------------------------------------------ */

export interface DoctorListItem {
  id: ID;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  title: DoctorTitle | null;
  specialty: IdName | null;
  isActive: boolean;
  appointmentsCount: number;
}

export interface DoctorDetail {
  id: ID;
  /** Linked staff profile (the doctor can sign in) when set. */
  profileId: ID | null;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  title: DoctorTitle | null;
  sex: DoctorSex | null;
  specialtyId: ID | null;
  specialty: IdName | null;
  qualifications: string | null;
  expertiseAreas: string | null;
  bio: string | null;
  yearsOfExperience: number | null;
  requiresAdvanceBooking: boolean;
  acceptsChildren: boolean;
  isActive: boolean;
  branchIds: ID[];
  appointmentsCount: number;
}

export interface GetDoctorsParams extends PaginationParams {
  /** Name or phone. */
  search?: string;
  specialtyId?: ID;
  branchId?: ID;
  isActive?: boolean;
}

export interface DoctorBody {
  fullName: string;
  title: DoctorTitle | null;
  sex: DoctorSex | null;
  specialtyId: ID | null;
  yearsOfExperience: number | null;
  requiresAdvanceBooking: boolean;
  acceptsChildren: boolean;
  qualifications: string | null;
  expertiseAreas: string | null;
  bio: string | null;
  branchIds: ID[];
}

/* ------------------------------------------------------------------ */
/* Doctor appointments tab                                             */
/* ------------------------------------------------------------------ */

export interface DoctorAppointment {
  id: ID;
  patientName: string;
  date: DateString;
  /** Null for day-only bookings whose time is not set yet. */
  startTime: TimeString | null;
  endTime: TimeString | null;
  status: AppointmentStatus;
  notes: string | null;
}

export interface GetDoctorAppointmentsParams extends PaginationParams {
  doctorId: ID;
  status?: AppointmentStatus;
  /** "YYYY-MM-DD". */
  date?: string;
}

/* ------------------------------------------------------------------ */
/* Doctor services                                                     */
/* ------------------------------------------------------------------ */

/** A service the doctor provides, with optional per-doctor overrides. */
export interface DoctorService {
  serviceId: ID;
  serviceName: string;
  /** Overrides the service price for this doctor. */
  price: Money | null;
  /** Overrides the service duration for this doctor. */
  durationMin: number | null;
}

export interface DoctorServiceInput {
  serviceId: ID;
  price: Money | null;
  durationMin: number | null;
}

export interface UpdateDoctorServicesBody {
  services: DoctorServiceInput[];
}

/* ------------------------------------------------------------------ */
/* Availability rules                                                  */
/* ------------------------------------------------------------------ */

export interface AvailabilityRule {
  id: ID;
  doctorId: ID;
  branchId: ID | null;
  branchName: string | null;
  dayOfWeek: DayOfWeek;
  startTime: TimeString;
  endTime: TimeString;
  slotDurationMin: number;
  mode: AvailabilityMode;
  /** Queue modes: the expected time per patient. */
  estimatedDurationMin: number | null;
  capType: QueueCapType;
  dailyCap: number | null;
  dailyCapMinutes: number | null;
  isActive: boolean;
  /** Only bookable through a referral. */
  referralOnly: boolean;
  note: string | null;
  /** Slots / days are generated up to this date. */
  generatedUntil: DateString | null;
  /** Empty = every service the doctor provides. */
  serviceIds: ID[];
}

export interface AvailabilityRuleBody {
  branchId: ID | null;
  dayOfWeek: DayOfWeek;
  startTime: TimeString;
  endTime: TimeString;
  mode: AvailabilityMode;
  slotDurationMin: number | null;
  estimatedDurationMin: number | null;
  capType: QueueCapType;
  dailyCap: number | null;
  dailyCapMinutes: number | null;
  referralOnly: boolean;
  note: string | null;
  serviceIds: ID[];
}

export interface GenerateSlotsBody {
  /** How many days ahead to generate. */
  days: number;
}

export interface GenerateSlotsResponse {
  /** Slots (or bookable days) created. */
  created: number;
  generatedUntil: DateString;
}

/* ------------------------------------------------------------------ */
/* Schedule: day summaries, slots, day bookings                         */
/* ------------------------------------------------------------------ */

/** One day in the availability strip. */
export interface ScheduleDaySummary {
  date: DateString;
  /** Mode of the day's rule, null when the doctor does not work that day. */
  mode: AvailabilityMode | null;
  available: number;
  booked: number;
  blocked: number;
}

export interface GetScheduleDaysParams {
  doctorId: ID;
  /** "YYYY-MM-DD". */
  from: string;
  /** "YYYY-MM-DD". */
  to: string;
}

export interface Slot {
  id: ID;
  date: DateString;
  startTime: TimeString;
  endTime: TimeString;
  isBlocked: boolean;
  referralOnly: boolean;
  appointment: { id: ID; patientName: string; status: AppointmentStatus } | null;
}

/** A booking on a queue / day-only day. */
export interface DayBooking {
  appointmentId: ID;
  patientName: string;
  orderNumber: number | null;
  arrivalOrder: number | null;
  /** Day-only: set by staff once the patient's time is decided. */
  startTime: TimeString | null;
  status: AppointmentStatus;
}

export interface ScheduleDayDetail {
  date: DateString;
  mode: AvailabilityMode | null;
  slots: Slot[];
  bookings: DayBooking[];
}

export interface SetBookingTimeBody {
  appointmentId: ID;
  startTime: TimeString;
}

/* ------------------------------------------------------------------ */
/* Queue (ORDER_BASED / ARRIVAL_BASED days)                             */
/* ------------------------------------------------------------------ */

export interface QueueBooking {
  appointmentId: ID;
  patientName: string;
  /** Booking order (ORDER_BASED). */
  orderNumber: number | null;
  /** Given at check-in (ARRIVAL_BASED, or arrivals on order days). */
  arrivalOrder: number | null;
  arrivedAt: DateString | null;
  skippedAt: DateString | null;
  status: AppointmentStatus;
}

export interface DoctorDayQueue {
  id: ID;
  date: DateString;
  mode: AvailabilityMode;
  nextOrder: number;
  nextArrival: number;
  /** The number being served now; null before the session starts. */
  currentOrder: number | null;
  dailyCap: number | null;
  capType: QueueCapType;
  /** Patients can see the number being served. */
  trackCurrentOrder: boolean;
  bookings: QueueBooking[];
}

export interface QueueDayArgs {
  doctorId: ID;
  /** "YYYY-MM-DD". */
  date: string;
}

export interface AdvanceQueueArgs extends QueueDayArgs {
  /** Mark the patient being served as completed before calling the next one. */
  completeCurrent: boolean;
}

export interface QueueBookingArgs extends QueueDayArgs {
  appointmentId: ID;
}

export interface UpdateQueueSettingsArgs extends QueueDayArgs {
  trackCurrentOrder: boolean;
}
