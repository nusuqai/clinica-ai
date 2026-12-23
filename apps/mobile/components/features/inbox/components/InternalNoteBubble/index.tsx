import { View } from 'react-native';
import { t } from 'i18next';
import { Icon, Text } from '@/components/shared/ui';
import { formatTime } from '@/utils/format';
import { InternalNoteBubbleProps } from './types';
import styles from './styles';

/** An internal note in the thread (team only, never sent to the customer). */
export default function InternalNoteBubble({ note }: InternalNoteBubbleProps) {
  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={`${t('INBOX_INTERNAL_NOTE_HINT')}. ${note.authorName}: ${note.content}`}
    >
      <View style={styles.header}>
        <Icon name="stickyNote" size={14} color="warning" />
        <Text
          variant="xsm"
          color="warning"
          fontFamily="font700"
          autoTranslate={false}
          style={styles.author}
        >
          {note.authorName}
        </Text>
        <Text variant="xsm" color="caption" autoTranslate={false}>
          {formatTime(note.createdAt)}
        </Text>
      </View>
      <Text variant="sm" color="heading" autoTranslate={false} selectable>
        {note.content}
      </Text>
      <Text variant="xsm" color="warning">
        INBOX_INTERNAL_NOTE_HINT
      </Text>
    </View>
  );
}
