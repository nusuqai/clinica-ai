import { View } from 'react-native';
import { Text } from '@/components/shared/ui';
import { getLabelHex } from '../../constants';
import { LabelChipsProps, LabelDotProps } from './types';
import styles from './styles';

/** Coloured dot of a label (the colour is the member's own choice). */
export function LabelDot({ color, size = 8 }: LabelDotProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: getLabelHex(color),
      }}
    />
  );
}

/** A conversation's personal labels as small chips. */
export default function LabelChips({ labels, max = 3, size = 'sm' }: LabelChipsProps) {
  if (!labels.length) return null;
  const visible = labels.slice(0, max);
  const rest = labels.length - visible.length;

  return (
    <View style={styles.row}>
      {visible.map((label) => (
        <View key={label.id} style={[styles.chip, size === 'md' && styles.chipMd]}>
          <LabelDot color={label.color} />
          <Text variant="xsm" color="body" autoTranslate={false} numberOfLines={1}>
            {label.name}
          </Text>
        </View>
      ))}
      {rest > 0 && (
        <Text variant="xsm" color="caption" autoTranslate={false}>
          {`+${rest}`}
        </Text>
      )}
    </View>
  );
}
