import { useCallback } from 'react';
import { t } from 'i18next';
import { StaffAssistantMember } from '@/apis/services/assistant/types';
import {
  useSetMemberAssistantEnabledMutation,
  useUnlinkMemberWhatsappMutation,
} from '@/apis/services/assistant';
import { showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';

/** Toggle a member's assistant and unlink their WhatsApp (confirmed). */
export default function useMemberAssistantActions() {
  const [setEnabled, { isLoading: isToggling }] = useSetMemberAssistantEnabledMutation();
  const [unlinkWhatsapp, { isLoading: isUnlinking }] = useUnlinkMemberWhatsappMutation();

  const toggle = useCallback(
    async (member: StaffAssistantMember, assistantEnabled: boolean) => {
      try {
        await setEnabled({ memberId: member.memberId, assistantEnabled }).unwrap();
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [setEnabled]
  );

  const unlink = useCallback(
    async (member: StaffAssistantMember) => {
      const { confirmed } = await showConfirm({
        title: 'ASSISTANT_UNLINK_TITLE',
        description: t('ASSISTANT_UNLINK_DESCRIPTION', { name: member.fullName }),
        autoTranslate: false,
        confirmTitle: 'ASSISTANT_UNLINK',
        isDestructive: true,
      });
      if (!confirmed) return;
      try {
        await unlinkWhatsapp(member.memberId).unwrap();
        showSuccessMsg({ msg: t('ASSISTANT_UNLINKED') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [unlinkWhatsapp]
  );

  return { toggle, unlink, isBusy: isToggling || isUnlinking };
}
