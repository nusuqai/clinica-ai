import { View } from 'react-native';
import { t } from 'i18next';
import { Text } from '@/components/shared/ui';
import { formatNumber } from '@/utils/format';
import { BarRowProps } from './types';
import styles, { BAR_FILL_COLORS } from './styles';

/** One labeled horizontal bar: label + value as text, track filled by value / max. */
export default function BarRow({
  label,
  autoTranslate = true,
  value,
  max,
  valueText,
  caption,
  tone = 'primary',
}: BarRowProps) {
  const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  const shownValue = valueText ?? formatNumber(value);
  const shownLabel = autoTranslate ? t(label) : label;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={`${shownLabel}: ${shownValue}${caption ? `، ${caption}` : ''}`}
    >
      <View style={styles.header}>
        <View style={styles.labelBlock}>
          <Text variant="sm" color="body" numberOfLines={1} autoTranslate={false}>
            {shownLabel}
          </Text>
          {!!caption && (
            <Text variant="xsm" color="caption" autoTranslate={false}>
              {caption}
            </Text>
          )}
        </View>
        <Text variant="sm" fontFamily="font700" autoTranslate={false}>
          {shownValue}
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${ratio * 100}%`, backgroundColor: BAR_FILL_COLORS[tone] },
          ]}
        />
      </View>
    </View>
  );
}
