import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, Icon, ListRow } from '@/components/shared/ui';
import { formatDate } from '@/utils/format';
import { KnowledgeDocRowProps } from './types';
import styles from './styles';

/** Knowledge document card: title, summary, active badge, last edit date. */
export default function KnowledgeDocRow({ doc, onPress }: KnowledgeDocRowProps) {
  return (
    <ListRow
      isCard
      onPress={onPress}
      leading={
        <View style={styles.iconChip}>
          <Icon name="fileText" size={20} color="action" />
        </View>
      }
      title={doc.title}
      subtitle={doc.summary ?? undefined}
      meta={`${t('KB_LAST_UPDATED')}: ${formatDate(doc.updatedAt)}`}
      trailing={
        <Badge
          label={doc.isActive ? 'KB_STATUS_ACTIVE' : 'KB_STATUS_INACTIVE'}
          tone={doc.isActive ? 'success' : 'neutral'}
        />
      }
    />
  );
}
