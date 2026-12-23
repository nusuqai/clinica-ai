import { View } from 'react-native';
import { t } from 'i18next';
import { Text } from '@/components/shared/ui';
import { StepIndicatorProps } from './types';
import styles from './styles';

/** Segmented progress for multi-step flows (booking). */
export default function StepIndicator({ steps, current }: StepIndicatorProps) {
  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('APPT_STEP_OF', {
        current: current + 1,
        total: steps.length,
        name: t(steps[current]),
      })}
    >
      {steps.map((step, index) => (
        <View key={step} style={styles.step}>
          <View
            style={[
              styles.bar,
              index < current && styles.barDone,
              index === current && styles.barCurrent,
            ]}
          />
          <Text
            variant="xsm"
            color={index === current ? 'heading' : 'caption'}
            fontFamily={index === current ? 'font700' : 'font400'}
            numberOfLines={1}
          >
            {step}
          </Text>
        </View>
      ))}
    </View>
  );
}
