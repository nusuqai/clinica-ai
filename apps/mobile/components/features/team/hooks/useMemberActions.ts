import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { ClinicMember } from '@/apis/services/team/types';
import { useRemoveTeamMemberMutation, useResendTeamInviteMutation } from '@/apis/services/team';
import { SheetAction, showActions, showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';

/** The ⋮ menu of a team member: role, branches, resend invite, remove. */
export default function useMemberActions() {
  const router = useRouter();
  const [resendInvite] = useResendTeamInviteMutation();
  const [removeMember] = useRemoveTeamMemberMutation();

  return useCallback(
    async (member: ClinicMember) => {
      const actions: SheetAction[] = [
        ...(member.role !== 'DOCTOR'
          ? [{ key: 'role', label: 'TEAM_CHANGE_ROLE', icon: 'shieldCheck' as const }]
          : []),
        { key: 'branches', label: 'TEAM_EDIT_BRANCHES', icon: 'mapPin' },
        ...(!member.hasLoggedIn
          ? [{ key: 'resend', label: 'TEAM_RESEND_INVITE', icon: 'send' as const }]
          : []),
        { key: 'remove', label: 'TEAM_REMOVE', icon: 'trash2', isDestructive: true },
      ];
      const key = await showActions({ title: member.fullName, actions });

      if (key === 'role' || key === 'branches') {
        router.push({ pathname: '/team/members/[id]', params: { id: member.id } });
        return;
      }
      try {
        if (key === 'resend') {
          await resendInvite(member.id).unwrap();
          showSuccessMsg({ msg: t('TEAM_INVITE_RESENT') });
        }
        if (key === 'remove') {
          const { confirmed } = await showConfirm({
            title: 'TEAM_REMOVE_MEMBER_TITLE',
            description: t('TEAM_REMOVE_MEMBER_DESCRIPTION', { name: member.fullName }),
            autoTranslate: false,
            confirmTitle: 'TEAM_REMOVE',
            isDestructive: true,
          });
          if (!confirmed) return;
          await removeMember(member.id).unwrap();
          showSuccessMsg({ msg: t('TEAM_MEMBER_REMOVED') });
        }
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [removeMember, resendInvite, router]
  );
}
