import { TouchableOpacity, View } from 'react-native';
import { Icon, Text } from '@/components/shared/ui';
import { SelectRowProps } from './types';
import styles from './styles';

/** A selectable option in the inbox sheets (radio or checkbox). */
export default function SelectRow({
  title,
  subtitle,
  leading,
  isSelected,
  isMulti = false,
  onPress,
  autoTranslate = false,
  trailing,
}: SelectRowProps) {
  return (
    <TouchableOpacity
      style={[styles.row, isSelected && styles.selected]}
      onPress={onPress}
      accessibilityRole={isMulti ? 'checkbox' : 'radio'}
      accessibilityState={isMulti ? { checked: isSelected } : { selected: isSelected }}
    >
      {isMulti ? (
        <Icon
          name={isSelected ? 'squareCheck' : 'square'}
          size={20}
          color={isSelected ? 'action' : 'caption'}
        />
      ) : (
        <View style={[styles.radio, isSelected && styles.radioOn]}>
          {isSelected && <View style={styles.radioDot} />}
        </View>
      )}
      {leading}
      <View style={styles.body}>
        <Text variant="md" autoTranslate={autoTranslate} numberOfLines={1}>
          {title}
        </Text>
        {!!subtitle && (
          <Text variant="xsm" color="caption" autoTranslate={autoTranslate} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {trailing}
    </TouchableOpacity>
  );
}
