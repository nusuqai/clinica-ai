import { Pressable, View } from 'react-native';
import { t } from 'i18next';
import { Badge, DateField, Icon, Text } from '@/components/shared/ui';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import { formatTime } from '@/utils/format';
import { DayBookingRowProps } from './types';
import styles from './styles';

/** A booking on a queue or day-only day (order number, patient, status, time). */
export default function DayBookingRow({ booking, onSetTime, onPress }: DayBookingRowProps) {
  const meta = APPOINTMENT_STATUS_META[booking.status];
  const number = booking.orderNumber ?? booking.arrivalOrder;
  const caption = [
    booking.arrivalOrder !== null ? `${t('SCHEDULE_ARRIVAL_ORDER')} ${booking.arrivalOrder}` : null,
    booking.startTime ? formatTime(booking.startTime) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.container}>
      <Pressable
        style={styles.row}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={booking.patientName}
      >
        <View style={styles.number}>
          {number !== null ? (
            <Text variant="md" fontFamily="font700" color="primary" autoTranslate={false}>
              {String(number)}
            </Text>
          ) : (
            <Icon name="user" size={16} color="action" />
          )}
        </View>
        <View style={styles.text}>
          <Text variant="md" fontFamily="font600" autoTranslate={false} numberOfLines={1}>
            {booking.patientName}
          </Text>
          {!!caption && (
            <Text variant="xsm" color="caption" autoTranslate={false}>
              {caption}
            </Text>
          )}
        </View>
        <Badge label={meta.label} tone={meta.tone} />
      </Pressable>
      {!!onSetTime && (
        <DateField
          mode="time"
          label="SCHEDULE_SET_TIME"
          value={booking.startTime}
          onChange={(value) => value && onSetTime(value)}
        />
      )}
    </View>
  );
}
