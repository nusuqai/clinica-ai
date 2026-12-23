import { Pressable, View } from 'react-native';
import { Checkbox, RadioButton, Text } from '@/components/shared/ui';
import { ChoiceRowProps } from './types';
import styles from './styles';

/** A selectable row (checkbox or radio) whose label can be API data. */
export default function ChoiceRow({
  label,
  description,
  isSelected,
  onPress,
  type = 'checkbox',
  autoTranslate = false,
  trailing,
  disabled,
}: ChoiceRowProps) {
  return (
    <Pressable
      style={[styles.row, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={type === 'radio' ? 'radio' : 'checkbox'}
      accessibilityState={{ checked: isSelected, disabled }}
    >
      {type === 'radio' ? (
        <RadioButton selected={isSelected} onPress={disabled ? undefined : onPress} />
      ) : (
        <Checkbox checked={isSelected} size={20} onPress={disabled ? undefined : onPress} />
      )}
      <View style={styles.text}>
        <Text variant="md" autoTranslate={autoTranslate}>
          {label}
        </Text>
        {!!description && (
          <Text variant="xsm" color="caption" autoTranslate={autoTranslate}>
            {description}
          </Text>
        )}
      </View>
      {trailing}
    </Pressable>
  );
}
