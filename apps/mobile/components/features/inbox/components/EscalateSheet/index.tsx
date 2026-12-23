import { useState } from 'react';
import { View } from 'react-native';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import { useEscalateConversationMutation } from '@/apis/services/inbox';
import { Button, Input, Text } from '@/components/shared/ui';
import showSuccessMsg from '@/utils/showSuccessMsg';
import useResetOnOpen from '../../hooks/useResetOnOpen';
import InboxSheet from '../InboxSheet';
import TeamMemberList from '../TeamMemberList';
import { EscalateSheetProps } from './types';
import styles from './styles';

/** Escalate the conversation to a teammate with an optional note. */
export default function EscalateSheet({
  isVisible,
  onClose,
  conversationId,
  messageId,
}: EscalateSheetProps) {
  const [memberId, setMemberId] = useState<ID | null>(null);
  const [note, setNote] = useState('');
  const [escalate, { isLoading }] = useEscalateConversationMutation();

  useResetOnOpen(isVisible, () => {
    setMemberId(null);
    setNote('');
  });

  const submit = async () => {
    if (!memberId) return;
    try {
      await escalate({
        conversationId,
        memberId,
        note: note.trim() || undefined,
        messageId,
      }).unwrap();
      showSuccessMsg({ msg: t('INBOX_ESCALATED') });
      onClose();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <InboxSheet
      isVisible={isVisible}
      onClose={onClose}
      title="INBOX_ESCALATE_TO_TEAMMATE"
      footer={
        <Button
          title="INBOX_ESCALATE"
          isFullWidth
          isLoading={isLoading}
          disabled={!memberId}
          onPress={() => void submit()}
        />
      }
    >
      <View style={styles.section}>
        <Text variant="sm" color="body">
          INBOX_ESCALATE_PICK_TEAMMATE
        </Text>
        <TeamMemberList selectedId={memberId} onSelect={setMemberId} isEnabled={isVisible} />
      </View>
      <Input
        label="INBOX_NOTE_FOR_TEAMMATE"
        placeholder="INBOX_ESCALATE_NOTE_PLACEHOLDER"
        isOptional
        multiline
        value={note}
        onChange={setNote}
        inputStyle={styles.multiline}
      />
    </InboxSheet>
  );
}
