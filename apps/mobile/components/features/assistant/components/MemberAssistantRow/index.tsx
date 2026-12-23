import { View } from 'react-native';
import { Avatar, Badge, IconButton, Switch, Text } from '@/components/shared/ui';
import { MemberAssistantRowProps } from './types';
import styles from './styles';

/** A member's assistant switch and WhatsApp link state (with unlink). */
export default function MemberAssistantRow({
  member,
  onToggle,
  onUnlink,
  disabled,
}: MemberAssistantRowProps) {
  return (
    <View style={styles.row}>
      <Avatar name={member.fullName} />
      <View style={styles.body}>
        <Text variant="md" fontFamily="font500" autoTranslate={false} numberOfLines={1}>
          {member.fullName}
        </Text>
        <View style={styles.status}>
          <Badge
            label={
              member.whatsappLinked ? 'ASSISTANT_WHATSAPP_LINKED' : 'ASSISTANT_WHATSAPP_NOT_LINKED'
            }
            tone={member.whatsappLinked ? 'success' : 'neutral'}
            icon={member.whatsappLinked ? 'link' : 'unlink'}
            size="sm"
          />
          {member.whatsappLinked && !!member.whatsappPhone && (
            <Text variant="xsm" color="caption" autoTranslate={false} style={styles.ltr}>
              {member.whatsappPhone}
            </Text>
          )}
        </View>
      </View>
      {member.whatsappLinked && (
        <IconButton
          icon="unlink"
          tone="danger"
          accessibilityLabel="ASSISTANT_UNLINK_WHATSAPP"
          onPress={onUnlink}
          disabled={disabled}
        />
      )}
      <Switch value={member.assistantEnabled} onValueChange={onToggle} disabled={disabled} />
    </View>
  );
}
