import { View } from 'react-native';
import Text from '@/components/shared/ui/Text/Base';
import Icon from '@/components/shared/ui/Icon';
import PressableScale from '@/components/shared/ui/PressableScale';
import Skeleton from '@/components/shared/ui/Skeleton/Skeleton';
import { TONE_STYLES } from '@/components/shared/ui/Badge/styles';
import { StatCardProps } from './types';
import styles from './styles';

/** KPI tile: icon, big number, label. Two per row on the home screens. */
export default function StatCard({ label, value, icon, tone = 'primary', onPress }: StatCardProps) {
  const toneStyle = TONE_STYLES[tone];

  return (
    <PressableScale
      style={styles.card}
      onPress={onPress}
      disabled={!onPress}
      hasHaptics={!!onPress}
    >
      <View style={[styles.iconChip, toneStyle.container]}>
        <Icon name={icon} size={18} color={toneStyle.icon} />
      </View>
      {value === undefined ? (
        <Skeleton width="50%" height={26} />
      ) : (
        <Text variant="H2" autoTranslate={false} numberOfLines={1}>
          {String(value)}
        </Text>
      )}
      <Text variant="sm" color="caption" numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}
