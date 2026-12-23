import { Pressable, TouchableOpacity, View } from 'react-native';
import { t } from 'i18next';
import { Avatar, Icon, Text } from '@/components/shared/ui';
import { formatShortStamp } from '@/utils/format';
import { getContactName, getLastMessagePreview } from '../../utils';
import LabelChips from '../LabelChips';
import { ConversationRowProps } from './types';
import styles from './styles';

/** One conversation in the inbox list, WhatsApp style. */
export default function ConversationRow({
  conversation,
  onPress,
  onOpenMenu,
}: ConversationRowProps) {
  const name = getContactName(conversation);
  const hasUnread = conversation.unreadCount > 0;
  const stamp = formatShortStamp(conversation.lastMessage?.createdAt ?? conversation.updatedAt);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        hasUnread && styles.rowUnread,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      onLongPress={onOpenMenu}
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityHint={
        hasUnread ? `${conversation.unreadCount} ${t('INBOX_UNREAD_SUFFIX')}` : undefined
      }
      accessibilityActions={[{ name: 'longpress', label: t('MORE_ACTIONS') }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'longpress') onOpenMenu();
      }}
    >
      <View style={styles.avatarWrap}>
        <Avatar name={name} />
        <View style={styles.channelBadge}>
          <Icon
            name={conversation.channel === 'WHATSAPP' ? 'messageCircle' : 'globe'}
            size={12}
            color={conversation.channel === 'WHATSAPP' ? 'success' : 'info'}
          />
        </View>
        {conversation.hasUnresolvedEscalation && (
          <View
            style={styles.escalationDot}
            accessible
            accessibilityLabel={t('INBOX_ESCALATED_BADGE')}
          />
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text
            variant="lg"
            fontFamily={hasUnread ? 'font700' : undefined}
            autoTranslate={false}
            numberOfLines={1}
            style={[
              styles.name,
              !conversation.whatsappName && !conversation.userName && styles.ltr,
            ]}
          >
            {name}
          </Text>
          <Text variant="xsm" color={hasUnread ? 'primary' : 'caption'} autoTranslate={false}>
            {stamp}
          </Text>
        </View>

        <View style={styles.previewLine}>
          <Text
            variant="sm"
            color={hasUnread ? 'heading' : 'body'}
            autoTranslate={false}
            numberOfLines={1}
            style={styles.preview}
          >
            {getLastMessagePreview(conversation.lastMessage)}
          </Text>
          {conversation.isPinned && <Icon name="pin" size={14} color="caption" />}
          {hasUnread && (
            <View style={styles.unread}>
              <Text variant="xsm" fontFamily="font700" color="onAction" autoTranslate={false}>
                {conversation.unreadCount > 99 ? '99+' : String(conversation.unreadCount)}
              </Text>
            </View>
          )}
        </View>

        {(conversation.labels.length > 0 ||
          !!conversation.assignedTo ||
          conversation.needsReply) && (
          <View style={styles.metaLine}>
            {conversation.needsReply && (
              <Text variant="xsm" color="warning" fontFamily="font600">
                INBOX_NEEDS_REPLY_BADGE
              </Text>
            )}
            {!!conversation.assignedTo && (
              <View style={styles.assignee}>
                <Icon name="userCheck" size={12} color="caption" />
                <Text variant="xsm" color="caption" autoTranslate={false} numberOfLines={1}>
                  {conversation.assignedTo.fullName}
                </Text>
              </View>
            )}
            <LabelChips labels={conversation.labels} max={2} />
          </View>
        )}
      </View>

      <TouchableOpacity
        style={styles.menuButton}
        onPress={onOpenMenu}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t('MORE_ACTIONS')}
      >
        <Icon name="ellipsisVertical" size={18} color="caption" />
      </TouchableOpacity>
    </Pressable>
  );
}
