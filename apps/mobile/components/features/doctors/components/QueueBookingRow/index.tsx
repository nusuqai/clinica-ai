import { Pressable, View } from 'react-native';
import { t } from 'i18next';
import { Badge, Button, Icon, Text } from '@/components/shared/ui';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import { formatTime } from '@/utils/format';
import { QueueBookingRowProps } from './types';
import styles from './styles';

const DONE_STATUSES = ['COMPLETED', 'CANCELLED', 'NO_SHOW'];

/** One patient in the day's queue, with check-in / skip / recall. */
export default function QueueBookingRow({
  booking,
  queueNumber,
  isCurrent,
  canManage,
  isBusy,
  onCheckIn,
  onSkip,
  onRecall,
  onPress,
}: QueueBookingRowProps) {
  const isDone = DONE_STATUSES.includes(booking.status);
  const isSkipped = !!booking.skippedAt && !isDone;
  const status = APPOINTMENT_STATUS_META[booking.status];

  const canCheckIn = canManage && !booking.arrivedAt && !isDone;
  const canSkip = canManage && !isSkipped && !isDone && !isCurrent;
  const canRecall = canManage && isSkipped;

  return (
    <View style={[styles.container, isCurrent && styles.current, isSkipped && styles.skipped]}>
      <Pressable
        style={styles.row}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${queueNumber ?? ''} ${booking.patientName}`}
      >
        <View style={[styles.number, isCurrent && styles.numberCurrent]}>
          <Text variant="H4" color={isCurrent ? 'onAction' : 'heading'} autoTranslate={false}>
            {queueNumber !== null ? String(queueNumber) : '—'}
          </Text>
        </View>
        <View style={styles.text}>
          <Text variant="md" fontFamily="font600" autoTranslate={false} numberOfLines={1}>
            {booking.patientName}
          </Text>
          <View style={styles.badges}>
            {isCurrent && <Badge label="SCHEDULE_NOW_SERVING" tone="primary" />}
            {isSkipped && <Badge label="SCHEDULE_SKIPPED" tone="warning" />}
            {!!booking.arrivedAt && !isDone && (
              <Badge
                label={`${t('SCHEDULE_ARRIVED')} ${formatTime(booking.arrivedAt)}`}
                autoTranslate={false}
                tone="success"
              />
            )}
            {(isDone || (!isCurrent && !isSkipped && !booking.arrivedAt)) && (
              <Badge label={status.label} tone={status.tone} />
            )}
          </View>
        </View>
      </Pressable>

      {(canCheckIn || canSkip || canRecall) && (
        <View style={styles.actions}>
          {canCheckIn && (
            <View style={styles.action}>
              <Button
                title="SCHEDULE_CHECK_IN"
                size="md"
                variant="outlined"
                isFullWidth
                disabled={isBusy}
                prefix={<Icon name="userCheck" size={16} color="success" />}
                onPress={() => onCheckIn()}
              />
            </View>
          )}
          {canSkip && (
            <View style={styles.action}>
              <Button
                title="SCHEDULE_SKIP"
                size="md"
                variant="ghost"
                isFullWidth
                disabled={isBusy}
                prefix={
                  <View style={GLOBAL_STYLES.flipInArabic}>
                    <Icon name="skipForward" size={16} color="warning" />
                  </View>
                }
                onPress={() => onSkip()}
              />
            </View>
          )}
          {canRecall && (
            <View style={styles.action}>
              <Button
                title="SCHEDULE_RECALL"
                size="md"
                variant="outlined"
                isFullWidth
                disabled={isBusy}
                prefix={<Icon name="undo2" size={16} color="action" />}
                onPress={() => onRecall()}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}
