import { Pressable, View } from 'react-native';
import { Checkbox, Text } from '@/components/shared/ui';
import { CheckRowProps } from './types';
import styles from './styles';

/** A checkbox with a plain-text label; the whole row is the tap target. */
export default function CheckRow({
  label,
  description,
  checked,
  onPress,
  disabled,
}: CheckRowProps) {
  return (
    <Pressable
      style={[styles.row, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
    >
      <Checkbox checked={checked} onPress={onPress} />
      <View style={styles.text}>
        <Text variant="md" autoTranslate={false}>
          {label}
        </Text>
        {!!description && (
          <Text variant="xsm" color="caption" autoTranslate={false}>
            {description}
          </Text>
        )}
      </View>
    </Pressable>
  );
}
