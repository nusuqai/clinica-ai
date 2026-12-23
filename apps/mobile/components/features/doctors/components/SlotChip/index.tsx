import { TouchableOpacity, View } from 'react-native';
import { t } from 'i18next';
import { Icon, Text } from '@/components/shared/ui';
import { formatTime } from '@/utils/format';
import { SlotChipProps } from './types';
import styles from './styles';

/** One generated slot: tap to block / unblock; booked slots show the patient. */
export default function SlotChip({ slot, onPress, disabled }: SlotChipProps) {
  const isBooked = !!slot.appointment;
  const stateLabel = isBooked
    ? (slot.appointment?.patientName ?? t('SCHEDULE_BOOKED'))
    : slot.isBlocked
      ? t('SCHEDULE_BLOCKED')
      : t('SCHEDULE_AVAILABLE');
  const textColor = isBooked ? 'info' : slot.isBlocked ? 'danger' : 'success';

  return (
    <TouchableOpacity
      style={[styles.chip, slot.isBlocked && styles.blocked, isBooked && styles.booked]}
      onPress={onPress}
      disabled={isBooked || disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isBooked || disabled }}
      accessibilityLabel={`${formatTime(slot.startTime)}، ${stateLabel}`}
      accessibilityHint={
        isBooked
          ? undefined
          : t(slot.isBlocked ? 'SCHEDULE_TAP_TO_UNBLOCK' : 'SCHEDULE_TAP_TO_BLOCK')
      }
    >
      <View style={styles.timeRow}>
        {slot.isBlocked && <Icon name="ban" size={12} color="danger" />}
        {slot.referralOnly && <Icon name="link" size={12} color="warning" />}
        <Text
          variant="sm"
          fontFamily="font700"
          color={textColor}
          autoTranslate={false}
          style={styles.ltr}
        >
          {formatTime(slot.startTime)}
        </Text>
      </View>
      <Text
        variant="xsm"
        color={isBooked ? 'body' : 'caption'}
        autoTranslate={false}
        numberOfLines={1}
      >
        {stateLabel}
      </Text>
    </TouchableOpacity>
  );
}
