import { ID } from '@/apis/@types/common';
import { AssignableRole } from '@/apis/services/team/types';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A STAFF member needs a custom role. */
export const validateRoleAccess = (value: { role: AssignableRole; clinicRoleId: ID | null }) =>
  value.role === 'ADMIN' || !!value.clinicRoleId || 'TEAM_PICK_ROLE_ERROR';

/** "Specific branches only" needs at least one branch. */
export const validateBranchAccess = (value: { allBranches: boolean; branchIds: ID[] }) =>
  value.allBranches || value.branchIds.length > 0 || 'TEAM_PICK_BRANCH_ERROR';
