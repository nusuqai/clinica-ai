import { TouchableOpacity, View } from 'react-native';
import { Badge, Checkbox, EmptyState, Text } from '@/components/shared/ui';
import { RecipientsPickerProps } from './types';
import styles from './styles';

/** Multi-select of team members who receive the daily report, with readiness badges. */
export default function RecipientsPicker({
  candidates,
  selectedIds,
  onToggle,
}: RecipientsPickerProps) {
  if (!candidates.length) {
    return <EmptyState isCompact icon="users" title="REPORTS_NO_RECIPIENT_CANDIDATES" />;
  }

  return (
    <View style={styles.list}>
      {candidates.map((member) => {
        const isSelected = selectedIds.includes(member.memberId);
        return (
          <TouchableOpacity
            key={member.memberId}
            style={[styles.row, isSelected && styles.rowSelected]}
            onPress={() => onToggle(member.memberId)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={member.fullName}
          >
            <Checkbox checked={isSelected} onPress={() => onToggle(member.memberId)} />
            <View style={styles.body}>
              <Text variant="md" fontFamily="font500" autoTranslate={false}>
                {member.fullName}
              </Text>
              {(!member.hasReportsPermission || !member.whatsappLinked) && (
                <View style={styles.badges}>
                  {!member.hasReportsPermission && (
                    <Badge label="REPORTS_NO_REPORTS_PERMISSION" tone="warning" icon="lock" />
                  )}
                  {!member.whatsappLinked && (
                    <Badge label="REPORTS_WHATSAPP_NOT_LINKED" tone="danger" icon="unlink" />
                  )}
                </View>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
