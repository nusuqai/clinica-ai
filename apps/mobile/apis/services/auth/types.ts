import { ClinicKind, ID, StaffRole } from '@/apis/@types/common';

/** Permission keys a STAFF member can hold (lib/permissions.ts on the web). ADMIN holds all. */
export type PermissionKey =
  | 'messages'
  | 'quick_replies'
  | 'appointments'
  | 'operations'
  | 'doctors'
  | 'services'
  | 'offers'
  | 'patient_packages'
  | 'patients'
  | 'medical_records'
  | 'agent'
  | 'whatsapp'
  | 'clinic'
  | 'branches'
  | 'reports';

export const ALL_PERMISSIONS: PermissionKey[] = [
  'messages',
  'quick_replies',
  'appointments',
  'operations',
  'doctors',
  'services',
  'offers',
  'patient_packages',
  'patients',
  'medical_records',
  'agent',
  'whatsapp',
  'clinic',
  'branches',
  'reports',
];

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface LoginResponse extends AuthTokenResponse {
  user: User;
}

export interface ForgotPasswordBody {
  email: string;
}

export interface ClinicSummary {
  id: ID;
  name: string;
  slug: string;
  kind: ClinicKind;
  logoUrl: string | null;
}

/** The signed-in staff member, scoped to the clinic they are working in. */
export interface User {
  id: ID;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  role: StaffRole;
  /** Effective permissions. ADMIN always receives every key. */
  permissions: PermissionKey[];
  /** False when the member is limited to `branchIds`. */
  allBranches: boolean;
  branchIds: ID[];
  /** Set when role is DOCTOR. */
  doctorId: ID | null;
  assistantEnabled: boolean;
  clinic: ClinicSummary;
}
