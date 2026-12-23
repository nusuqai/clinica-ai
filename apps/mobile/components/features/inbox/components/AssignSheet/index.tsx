import { useState } from 'react';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import { useAssignConversationMutation } from '@/apis/services/inbox';
import { Button } from '@/components/shared/ui';
import showSuccessMsg from '@/utils/showSuccessMsg';
import useResetOnOpen from '../../hooks/useResetOnOpen';
import InboxSheet from '../InboxSheet';
import TeamMemberList from '../TeamMemberList';
import { AssignSheetProps } from './types';

/** Assign the conversation to a teammate (or change / remove the assignment). */
export default function AssignSheet({
  isVisible,
  onClose,
  conversationId,
  currentMemberId,
}: AssignSheetProps) {
  const [selectedId, setSelectedId] = useState<ID | null>(currentMemberId);
  const [assign, { isLoading }] = useAssignConversationMutation();

  useResetOnOpen(isVisible, () => {
    setSelectedId(currentMemberId);
  });

  const save = async (memberId: ID | null) => {
    try {
      await assign({ conversationId, memberId }).unwrap();
      showSuccessMsg({ msg: t(memberId ? 'INBOX_ASSIGNED' : 'INBOX_UNASSIGNED') });
      onClose();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <InboxSheet
      isVisible={isVisible}
      onClose={onClose}
      title={currentMemberId ? 'INBOX_CHANGE_ASSIGNEE' : 'INBOX_ASSIGN_TO_TEAMMATE'}
      footer={
        <>
          <Button
            title="SAVE"
            isFullWidth
            isLoading={isLoading}
            disabled={!selectedId || selectedId === currentMemberId}
            onPress={() => void save(selectedId)}
          />
          {!!currentMemberId && (
            <Button
              title="INBOX_UNASSIGN"
              variant="ghost"
              isFullWidth
              disabled={isLoading}
              onPress={() => void save(null)}
            />
          )}
        </>
      }
    >
      <TeamMemberList selectedId={selectedId} onSelect={setSelectedId} isEnabled={isVisible} />
    </InboxSheet>
  );
}
