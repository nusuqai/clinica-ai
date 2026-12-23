import { View } from 'react-native';
import { Checkbox, PressableScale, RadioButton, Text } from '@/components/shared/ui';
import { SelectableRowProps } from './types';
import styles from './styles';

/** A tappable option card with a radio or checkbox (booking pickers). */
export default function SelectableRow({
  title,
  subtitle,
  isSelected,
  isMulti = false,
  disabled = false,
  onPress,
  trailing,
  children,
}: SelectableRowProps) {
  return (
    <View style={[styles.card, isSelected && styles.selected, disabled && styles.disabled]}>
      <PressableScale
        style={styles.row}
        onPress={onPress}
        disabled={disabled}
        hasHaptics={false}
        pressedScale={0.985}
        accessibilityRole={isMulti ? 'checkbox' : 'radio'}
        accessibilityState={{ checked: isSelected, disabled }}
        accessibilityLabel={title}
      >
        <View pointerEvents="none">
          {isMulti ? <Checkbox checked={isSelected} /> : <RadioButton selected={isSelected} />}
        </View>
        <View style={styles.body}>
          <Text variant="md" fontFamily="font600" autoTranslate={false} numberOfLines={2}>
            {title}
          </Text>
          {!!subtitle && (
            <Text variant="sm" color="caption" autoTranslate={false} numberOfLines={2}>
              {subtitle}
            </Text>
          )}
        </View>
        {trailing}
      </PressableScale>
      {isSelected && children}
    </View>
  );
}
