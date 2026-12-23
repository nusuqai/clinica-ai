import { PermissionKey } from '@/apis/services/auth/types';
import { DateString, ID, StaffRole } from '@/apis/@types/common';

/** A staff member of the clinic (ClinicMember). */
export interface ClinicMember {
  id: ID;
  fullName: string;
  email: string;
  role: StaffRole;
  /** Custom role for STAFF members. */
  clinicRoleId: ID | null;
  clinicRoleName: string | null;
  /** False when the member is limited to `branchIds`. */
  allBranches: boolean;
  branchIds: ID[];
  /** The member accepted the invite and signed in at least once. */
  hasLoggedIn: boolean;
  /** The signed-in member. */
  isMe: boolean;
  createdAt: DateString;
}

/** A custom permission set assigned to STAFF members. */
export interface ClinicRole {
  id: ID;
  name: string;
  description: string | null;
  permissions: PermissionKey[];
  membersCount: number;
}

/** Roles an admin can grant: clinic manager (all permissions) or staff with a custom role. */
export type AssignableRole = Extract<StaffRole, 'ADMIN' | 'STAFF'>;

export interface MemberAccessBody {
  role: AssignableRole;
  /** Required when `role` is STAFF. */
  clinicRoleId: ID | null;
  allBranches: boolean;
  /** Ignored when `allBranches` is true. */
  branchIds: ID[];
}

export interface InviteMemberBody extends MemberAccessBody {
  fullName: string;
  email: string;
}

export type UpdateMemberBody = Partial<MemberAccessBody>;

export interface ClinicRoleBody {
  name: string;
  description: string | null;
  permissions: PermissionKey[];
}
