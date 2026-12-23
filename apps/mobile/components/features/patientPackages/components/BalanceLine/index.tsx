import { View } from 'react-native';
import { ProgressLine, Text } from '@/components/shared/ui';
import { balanceSummary, remainingOf } from '../../utils';
import { BalanceLineProps } from './types';
import styles from './styles';

/** One credit line: what it covers, what is left, and a progress bar of the remainder. */
export default function BalanceLine({ balance }: BalanceLineProps) {
  const remaining = remainingOf(balance);
  return (
    <View style={styles.container}>
      <Text variant="sm" fontFamily="font500" autoTranslate={false} numberOfLines={1}>
        {balance.label}
      </Text>
      <Text variant="xsm" color="caption" autoTranslate={false}>
        {balanceSummary(balance)}
      </Text>
      <ProgressLine
        total={Math.max(balance.total, 1)}
        progress={remaining}
        customHeight={6}
        progressColor={styles.track.backgroundColor}
        fillColor={remaining > 0 ? styles.fill.backgroundColor : styles.fillEmpty.backgroundColor}
      />
    </View>
  );
}
