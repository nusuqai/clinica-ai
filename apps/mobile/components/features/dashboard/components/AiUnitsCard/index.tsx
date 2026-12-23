import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { Icon, PressableScale, Text } from '@/components/shared/ui';
import { formatNumber } from '@/utils/format';
import { AiUnitsCardProps } from './types';
import styles from './styles';

/** Remaining AI assistant units; red when exhausted, amber when low. Opens the usage report. */
export default function AiUnitsCard({ units }: AiUnitsCardProps) {
  const router = useRouter();
  const isOut = units.unitBalance <= 0;
  const isLow = !isOut && units.unitBalance <= units.lowUnitsThreshold;
  const tone = isOut ? 'danger' : isLow ? 'warning' : 'primary';

  return (
    <PressableScale
      style={[styles.card, isOut && styles.cardDanger, isLow && styles.cardWarning]}
      onPress={() => router.push('/ai/usage')}
    >
      <View style={[styles.iconChip, isOut && styles.chipDanger, isLow && styles.chipWarning]}>
        <Icon name="bot" size={20} color={isOut ? 'danger' : isLow ? 'warning' : 'action'} />
      </View>
      <View style={styles.body}>
        <Text variant="sm" color="caption">
          AI_UNITS
        </Text>
        <Text variant="H4" autoTranslate={false} color={tone === 'primary' ? 'heading' : tone}>
          {`${formatNumber(units.unitBalance)} ${t('UNIT')}`}
        </Text>
        {(isOut || isLow) && (
          <Text variant="xsm" color={tone}>
            {isOut ? 'AI_UNITS_OUT' : 'AI_UNITS_LOW'}
          </Text>
        )}
      </View>
      <Text variant="sm" fontFamily="font700" color="primary">
        USAGE_REPORT
      </Text>
    </PressableScale>
  );
}
