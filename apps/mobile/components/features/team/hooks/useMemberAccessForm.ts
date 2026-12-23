import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import { AssignableRole, ClinicMember } from '@/apis/services/team/types';
import { useUpdateTeamMemberMutation } from '@/apis/services/team';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface MemberAccessFormValues {
  access: { role: AssignableRole; clinicRoleId: ID | null };
  branches: { allBranches: boolean; branchIds: ID[] };
}

/** Change a member's role and branch access. Doctors keep their role; only branches change. */
export default function useMemberAccessForm(member: ClinicMember | undefined) {
  const router = useRouter();
  const [updateMember, { isLoading }] = useUpdateTeamMemberMutation();

  const form = useForm<MemberAccessFormValues>({
    defaultValues: {
      access: { role: 'STAFF', clinicRoleId: null },
      branches: { allBranches: true, branchIds: [] },
    },
  });

  useEffect(() => {
    if (!member) return;
    form.reset({
      access: {
        role: member.role === 'ADMIN' ? 'ADMIN' : 'STAFF',
        clinicRoleId: member.clinicRoleId,
      },
      branches: { allBranches: member.allBranches, branchIds: member.branchIds },
    });
  }, [member, form]);

  const submit = form.handleSubmit(async ({ access, branches }) => {
    if (!member) return;
    try {
      await updateMember({
        id: member.id,
        body: {
          ...(member.role !== 'DOCTOR'
            ? {
                role: access.role,
                clinicRoleId: access.role === 'STAFF' ? access.clinicRoleId : null,
              }
            : {}),
          allBranches: branches.allBranches,
          branchIds: branches.allBranches ? [] : branches.branchIds,
        },
      }).unwrap();
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return { control: form.control, submit, isSubmitting: isLoading };
}
