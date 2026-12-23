import { useState } from 'react';
import { View } from 'react-native';
import { t } from 'i18next';
import { NoteVisibility } from '@/apis/@types/common';
import { useAddMessageNoteMutation } from '@/apis/services/inbox';
import { Button, Input, SegmentedControl, Text } from '@/components/shared/ui';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { VISIBILITY_OPTIONS } from '../../constants';
import useResetOnOpen from '../../hooks/useResetOnOpen';
import InboxSheet from '../InboxSheet';
import { MessageNoteSheetProps } from './types';
import styles from './styles';

/** Attach a note to one message (only me / the whole team). */
export default function MessageNoteSheet({
  isVisible,
  onClose,
  conversationId,
  messageId,
}: MessageNoteSheetProps) {
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<NoteVisibility>('PRIVATE');
  const [hasError, setHasError] = useState(false);
  const [addNote, { isLoading }] = useAddMessageNoteMutation();

  useResetOnOpen(isVisible, () => {
    setContent('');
    setVisibility('PRIVATE');
    setHasError(false);
  });

  const submit = async () => {
    if (!messageId) return;
    if (!content.trim()) {
      setHasError(true);
      return;
    }
    try {
      await addNote({ conversationId, messageId, content: content.trim(), visibility }).unwrap();
      showSuccessMsg({ msg: t('INBOX_NOTE_SAVED') });
      onClose();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <InboxSheet
      isVisible={isVisible}
      onClose={onClose}
      title="INBOX_ADD_NOTE"
      footer={
        <Button title="SAVE" isFullWidth isLoading={isLoading} onPress={() => void submit()} />
      }
    >
      <Input
        label="INBOX_NOTE"
        placeholder="INBOX_NOTE_PLACEHOLDER"
        multiline
        autoFocus
        value={content}
        onChange={(text) => {
          setContent(text);
          if (hasError) setHasError(false);
        }}
        inputStyle={styles.multiline}
        error={hasError ? 'FIELD_REQUIRED' : undefined}
      />
      <View style={styles.section}>
        <Text variant="sm" color="body">
          INBOX_VISIBILITY
        </Text>
        <SegmentedControl
          options={VISIBILITY_OPTIONS}
          value={visibility}
          onChange={setVisibility}
        />
      </View>
    </InboxSheet>
  );
}
