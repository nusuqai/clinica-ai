import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import { AssignableRole } from '@/apis/services/team/types';
import { useInviteTeamMemberMutation } from '@/apis/services/team';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface InviteMemberFormValues {
  fullName: string;
  email: string;
  access: { role: AssignableRole; clinicRoleId: ID | null };
  branches: { allBranches: boolean; branchIds: ID[] };
}

/** Invite a member by email with a role and branch access. */
export default function useInviteMemberForm() {
  const router = useRouter();
  const [inviteMember, { isLoading }] = useInviteTeamMemberMutation();

  const form = useForm<InviteMemberFormValues>({
    defaultValues: {
      fullName: '',
      email: '',
      access: { role: 'STAFF', clinicRoleId: null },
      branches: { allBranches: true, branchIds: [] },
    },
  });

  const submit = form.handleSubmit(async ({ fullName, email, access, branches }) => {
    try {
      await inviteMember({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        role: access.role,
        clinicRoleId: access.role === 'STAFF' ? access.clinicRoleId : null,
        allBranches: branches.allBranches,
        branchIds: branches.allBranches ? [] : branches.branchIds,
      }).unwrap();
      showSuccessMsg({ msg: t('TEAM_INVITE_SENT') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return { control: form.control, submit, isSubmitting: isLoading };
}
