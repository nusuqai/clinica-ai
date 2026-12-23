import { AppointmentStatus, DateString, ID } from '@/apis/@types/common';
import { PaginationParams } from '@/apis/@types/general';

export interface PatientListItem {
  id: ID;
  fullName: string;
  phone: string | null;
  email: string | null;
  appointmentsCount: number;
  /** Most recent appointment (shown in the doctor's patient list). */
  lastAppointment: { date: DateString; status: AppointmentStatus } | null;
  createdAt: DateString;
}

export interface PatientDetail {
  id: ID;
  fullName: string;
  phone: string | null;
  email: string | null;
  /** The patient has activated their website login. */
  hasAccount: boolean;
  appointmentsCount: number;
  treatmentRecordsCount: number;
  createdAt: DateString;
}

export interface GetPatientsParams extends PaginationParams {
  search?: string;
}

export interface CreatePatientBody {
  fullName: string;
  phone: string;
  /** When set, the patient receives an invite to set a password. */
  email?: string;
}

/** What happened when the patient was added (shown once on the detail screen). */
export type CreatePatientOutcome = 'CREATED' | 'INVITED' | 'LINKED' | 'EMAIL_ERROR';

export interface CreatePatientResponse {
  patient: PatientDetail;
  outcome: CreatePatientOutcome;
}

export interface UpdatePatientBody {
  fullName: string;
  phone: string;
  email?: string | null;
}

/** Lightweight result for patient pickers (booking, operations, selling a package). */
export interface PatientOption {
  id: ID;
  fullName: string;
  phone: string | null;
}
