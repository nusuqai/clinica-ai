import { View } from 'react-native';
import { t } from 'i18next';
import { IconButton, Text } from '@/components/shared/ui';
import { BATCH_MINUTES_MAX, BATCH_MINUTES_MIN } from '../../constants';
import { BatchMinutesStepperProps } from './types';
import styles from './styles';

/** How often grouped alerts are sent, 1–30 minutes. */
export default function BatchMinutesStepper({
  value,
  onChange,
  disabled,
}: BatchMinutesStepperProps) {
  const clamp = (next: number) => Math.min(BATCH_MINUTES_MAX, Math.max(BATCH_MINUTES_MIN, next));

  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text variant="md" fontFamily="font500">
          ASSISTANT_BATCH_MINUTES
        </Text>
        <Text variant="sm" color="caption">
          ASSISTANT_BATCH_MINUTES_HINT
        </Text>
      </View>
      <View style={styles.stepper}>
        <IconButton
          icon="minus"
          accessibilityLabel="ASSISTANT_DECREASE"
          disabled={disabled || value <= BATCH_MINUTES_MIN}
          onPress={() => onChange(clamp(value - 1))}
        />
        <View style={styles.value} accessibilityLiveRegion="polite">
          <Text variant="lg" fontFamily="font700" autoTranslate={false}>
            {`${value} ${t('MINUTES_SHORT')}`}
          </Text>
        </View>
        <IconButton
          icon="plus"
          accessibilityLabel="ASSISTANT_INCREASE"
          disabled={disabled || value >= BATCH_MINUTES_MAX}
          onPress={() => onChange(clamp(value + 1))}
        />
      </View>
    </View>
  );
}
