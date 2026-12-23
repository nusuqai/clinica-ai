import { Image, View } from 'react-native';
import { t } from 'i18next';
import { Badge, Icon, IconButton, ListRow, Text } from '@/components/shared/ui';
import { QuickReplyRowProps } from './types';
import styles from './styles';

/** One saved reply in the quick replies screen. */
export default function QuickReplyRow({ quickReply, onPress, onOpenMenu }: QuickReplyRowProps) {
  return (
    <ListRow
      isCard
      showChevron={false}
      leading={
        quickReply.mediaUrl ? (
          <Image source={{ uri: quickReply.mediaUrl }} style={styles.thumb} />
        ) : (
          <View style={styles.iconChip}>
            <Icon name="zap" size={18} color="action" />
          </View>
        )
      }
      title={quickReply.title}
      subtitle={quickReply.content}
      footer={
        <View style={styles.footer}>
          {!!quickReply.category && (
            <Badge label={quickReply.category} autoTranslate={false} size="sm" tone="info" />
          )}
          <Text variant="xsm" color="caption" autoTranslate={false}>
            {`${t('INBOX_USED_TIMES')} ${quickReply.usageCount}`}
          </Text>
        </View>
      }
      trailing={
        <IconButton
          icon="ellipsisVertical"
          onPress={onOpenMenu}
          accessibilityLabel="MORE_ACTIONS"
        />
      }
      onPress={onPress}
      onLongPress={onOpenMenu}
    />
  );
}
