import { View } from 'react-native';
import { t } from 'i18next';
import { Text } from '@/components/shared/ui';
import { MetricTileProps } from './types';
import styles from './styles';

export { metricGridStyle } from './styles';

/** Small label above a large number. Laid out two per row inside a card. */
export default function MetricTile({
  label,
  value,
  caption,
  valueColor = 'heading',
  isWide,
}: MetricTileProps) {
  return (
    <View
      style={[styles.tile, isWide && styles.wide]}
      accessible
      accessibilityLabel={`${t(label)}: ${value}${caption ? `، ${caption}` : ''}`}
    >
      <Text variant="xsm" color="caption" numberOfLines={2}>
        {label}
      </Text>
      <Text variant="H4" color={valueColor} autoTranslate={false} numberOfLines={1}>
        {value}
      </Text>
      {!!caption && (
        <Text variant="xsm" color="caption" autoTranslate={false} numberOfLines={1}>
          {caption}
        </Text>
      )}
    </View>
  );
}
