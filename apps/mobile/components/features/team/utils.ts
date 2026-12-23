import { t } from 'i18next';
import { BranchOption } from '@/apis/services/lookups/types';
import { ClinicMember } from '@/apis/services/team/types';

/** "مدير العيادة" for admins, the custom role name for staff, "طبيب" for doctors. */
export function getMemberRoleLabel(member: ClinicMember) {
  if (member.role === 'ADMIN') return t('TEAM_ROLE_CLINIC_MANAGER');
  if (member.role === 'DOCTOR') return t('ROLE_DOCTOR');
  return member.clinicRoleName ?? t('TEAM_NO_ROLE');
}

/** "كل الفروع", or the first branch names and how many more. */
export function getBranchesSummary(member: ClinicMember, branches: BranchOption[] | undefined) {
  if (member.allBranches) return t('ALL_BRANCHES');
  if (!member.branchIds.length) return t('TEAM_NO_BRANCHES');
  const names = member.branchIds
    .map((id) => branches?.find((branch) => branch.id === id)?.name)
    .filter((name): name is string => !!name);
  if (!names.length) return `${member.branchIds.length} ${t('TEAM_BRANCHES_COUNT_SUFFIX')}`;
  const shown = names.slice(0, 2).join('، ');
  return names.length > 2 ? `${shown} +${names.length - 2}` : shown;
}
