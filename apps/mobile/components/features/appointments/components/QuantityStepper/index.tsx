import { View } from 'react-native';
import { IconButton, Text } from '@/components/shared/ui';
import { QuantityStepperProps } from './types';
import styles from './styles';

/** − value + control for quantities. */
export default function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  label = 'QUANTITY',
}: QuantityStepperProps) {
  return (
    <View style={styles.container}>
      <Text variant="sm" color="body">
        {label}
      </Text>
      <View style={styles.controls}>
        <IconButton
          icon="minus"
          accessibilityLabel="APPT_DECREASE"
          disabled={value <= min}
          onPress={() => onChange(Math.max(min, value - 1))}
        />
        <Text variant="lg" autoTranslate={false} isCentered style={styles.value}>
          {String(value)}
        </Text>
        <IconButton
          icon="plus"
          accessibilityLabel="APPT_INCREASE"
          disabled={value >= max}
          onPress={() => onChange(Math.min(max, value + 1))}
        />
      </View>
    </View>
  );
}
