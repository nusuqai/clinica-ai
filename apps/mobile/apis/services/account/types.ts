import { DateString, IdName, StaffRole } from '@/apis/@types/common';

/** The signed-in member's own profile (doctors also have a bio and services). */
export interface MyProfile {
  fullName: string;
  email: string;
  phone: string | null;
  role: StaffRole;
  clinicName: string;
  createdAt: DateString;
  /** Doctors only. */
  bio: string | null;
  /** Doctors only: services they provide (read-only here, managed by the admin). */
  services: IdName[];
  /** Doctors only. */
  appointmentsCount: number | null;
}

export interface UpdateMyProfileBody {
  fullName: string;
  phone?: string | null;
  bio?: string | null;
}
