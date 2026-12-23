import { ID, Money, ServiceKind, StaffRole } from '@/apis/@types/common';

/** Small option lists for pickers and filters (dropdowns, chips). */

export interface BranchOption {
  id: ID;
  name: string;
  isMain: boolean;
}

export interface DoctorOption {
  id: ID;
  fullName: string;
  specialtyName: string | null;
  isActive: boolean;
}

export interface ServiceOption {
  id: ID;
  name: string;
  kind: ServiceKind;
  categoryId: ID;
  categoryName: string;
  price: Money | null;
  durationMin: number | null;
  isActive: boolean;
}

export interface SpecialtyOption {
  id: ID;
  name: string;
}

export interface CategoryOption {
  id: ID;
  name: string;
}

export interface PackageOption {
  id: ID;
  name: string;
  price: Money;
  validityDays: number;
}

export interface TeamMemberOption {
  /** ClinicMember id. */
  id: ID;
  fullName: string;
  role: StaffRole;
}

export interface ServiceOptionsParams {
  /** Only services this doctor provides. */
  doctorId?: ID;
  kind?: ServiceKind;
  bookableOnly?: boolean;
}
