import { useCallback, useState } from 'react';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import { ConversationListItem } from '@/apis/services/inbox/types';
import {
  useAssignConversationMutation,
  useAssignConversationToMeMutation,
  useSetConversationPinnedMutation,
} from '@/apis/services/inbox';
import { showActions, SheetAction } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { getContactName } from '../utils';

export type ConversationSheetKey = 'labels' | 'assign' | 'reminder' | 'escalate';

export interface ConversationSheetState {
  key: ConversationSheetKey;
  conversation: Pick<ConversationListItem, 'id' | 'assignedTo' | 'labels'>;
  /** Set when escalating from a specific message. */
  messageId?: ID;
}

type MenuConversation = Pick<
  ConversationListItem,
  'id' | 'isPinned' | 'assignedTo' | 'labels' | 'whatsappName' | 'userName' | 'whatsappPhone'
>;

interface UseConversationActionsReturn {
  /** Last opened sheet (kept while it animates out). */
  sheet: ConversationSheetState | null;
  isSheetOpen: boolean;
  openMenu: (conversation: MenuConversation) => Promise<void>;
  openSheet: (state: ConversationSheetState) => void;
  closeSheet: () => void;
}

/**
 * The conversation menu shared by the list rows and the thread header:
 * pin, labels, assign / assign to me / unassign, reminder, escalate.
 * Render `<ConversationSheets {...} />` next to it for the dialogs.
 */
export default function useConversationActions(): UseConversationActionsReturn {
  const { user } = useSession();
  const [sheet, setSheet] = useState<ConversationSheetState | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [setPinned] = useSetConversationPinnedMutation();
  const [assignToMe] = useAssignConversationToMeMutation();
  const [assign] = useAssignConversationMutation();

  const openSheet = useCallback((state: ConversationSheetState) => {
    setSheet(state);
    setIsSheetOpen(true);
  }, []);

  const closeSheet = useCallback(() => setIsSheetOpen(false), []);

  const openMenu = useCallback(
    async (conversation: MenuConversation) => {
      const isAssignedToMe = !!user && conversation.assignedTo?.id === user.id;
      const actions: SheetAction[] = [
        {
          key: 'pin',
          label: conversation.isPinned ? 'INBOX_UNPIN' : 'INBOX_PIN',
          icon: 'pin',
        },
        { key: 'labels', label: 'INBOX_LABELS', icon: 'tags' },
        {
          key: 'assign',
          label: conversation.assignedTo ? 'INBOX_CHANGE_ASSIGNEE' : 'INBOX_ASSIGN_TO_TEAMMATE',
          icon: 'userPlus',
        },
      ];
      if (!isAssignedToMe) {
        actions.push({ key: 'assignMe', label: 'INBOX_ASSIGN_TO_ME', icon: 'userCheck' });
      }
      if (conversation.assignedTo) {
        actions.push({ key: 'unassign', label: 'INBOX_UNASSIGN', icon: 'userRoundX' });
      }
      actions.push(
        { key: 'reminder', label: 'INBOX_REMIND_TO_REVIEW', icon: 'alarmClock' },
        { key: 'escalate', label: 'INBOX_ESCALATE_TO_TEAMMATE', icon: 'flag' }
      );

      const key = await showActions({ title: getContactName(conversation), actions });
      if (!key) return;

      try {
        switch (key) {
          case 'pin':
            await setPinned({
              conversationId: conversation.id,
              isPinned: !conversation.isPinned,
            }).unwrap();
            showSuccessMsg({ msg: t(conversation.isPinned ? 'INBOX_UNPINNED' : 'INBOX_PINNED') });
            break;
          case 'assignMe':
            await assignToMe(conversation.id).unwrap();
            showSuccessMsg({ msg: t('INBOX_ASSIGNED_TO_YOU') });
            break;
          case 'unassign':
            await assign({ conversationId: conversation.id, memberId: null }).unwrap();
            showSuccessMsg({ msg: t('INBOX_UNASSIGNED') });
            break;
          case 'labels':
          case 'assign':
          case 'reminder':
          case 'escalate':
            openSheet({ key, conversation });
            break;
          default:
            break;
        }
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [user, setPinned, assignToMe, assign, openSheet]
  );

  return { sheet, isSheetOpen, openMenu, openSheet, closeSheet };
}
