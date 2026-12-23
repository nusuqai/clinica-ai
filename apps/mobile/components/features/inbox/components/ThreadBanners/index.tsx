import { View } from 'react-native';
import { t } from 'i18next';
import { Button, Icon, Text } from '@/components/shared/ui';
import { formatDateTime, formatRelative } from '@/utils/format';
import { ThreadBannersProps } from './types';
import styles from './styles';

/** Unresolved escalations and open reminders above the thread. */
export default function ThreadBanners({
  escalations,
  reminders,
  onResolveEscalation,
  onCompleteReminder,
  busyId,
}: ThreadBannersProps) {
  if (!escalations.length && !reminders.length) return null;

  return (
    <View style={styles.list}>
      {escalations.map((escalation) => (
        <View
          key={escalation.id}
          style={[styles.banner, styles.escalation]}
          accessibilityRole="alert"
        >
          <Icon name="flag" size={18} color="danger" />
          <View style={styles.body}>
            <Text variant="sm" color="danger" fontFamily="font700">
              INBOX_ESCALATION_BANNER_TITLE
            </Text>
            <Text variant="xsm" color="body" autoTranslate={false} numberOfLines={3}>
              {escalation.reason
                ? `${escalation.reason} · ${formatRelative(escalation.createdAt)}`
                : formatRelative(escalation.createdAt)}
            </Text>
          </View>
          <Button
            title="INBOX_MARK_REVIEWED"
            size="sm"
            variant="outlined"
            isLoading={busyId === escalation.id}
            onPress={() => onResolveEscalation(escalation.id)}
          />
        </View>
      ))}
      {reminders.map((reminder) => (
        <View key={reminder.id} style={[styles.banner, styles.reminder]}>
          <Icon name="alarmClock" size={18} color="info" />
          <View style={styles.body}>
            <Text variant="sm" color="info" fontFamily="font700" autoTranslate={false}>
              {`${t('INBOX_REMINDER')} · ${formatDateTime(reminder.dueAt)}`}
            </Text>
            {!!reminder.note && (
              <Text variant="xsm" color="body" autoTranslate={false} numberOfLines={2}>
                {reminder.note}
              </Text>
            )}
          </View>
          <Button
            title="INBOX_REMINDER_DONE"
            size="sm"
            variant="ghost"
            isLoading={busyId === reminder.id}
            onPress={() => onCompleteReminder(reminder.id)}
          />
        </View>
      ))}
    </View>
  );
}
