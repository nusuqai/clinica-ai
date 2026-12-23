import { Pressable, View } from 'react-native';
import { Checkbox, Text } from '@/components/shared/ui';
import { CheckRowProps } from './types';
import styles from './styles';

/** A full-width tappable checkbox row (branches, services). */
export default function CheckRow({
  label,
  description,
  checked,
  onToggle,
  autoTranslate = false,
  children,
}: CheckRowProps) {
  return (
    <View style={styles.container}>
      <Pressable
        style={styles.row}
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
      >
        <Checkbox checked={checked} size={22} onPress={onToggle} />
        <View style={styles.text}>
          <Text variant="md" autoTranslate={autoTranslate} numberOfLines={2}>
            {label}
          </Text>
          {!!description && (
            <Text variant="xsm" color="caption" autoTranslate={false} numberOfLines={1}>
              {description}
            </Text>
          )}
        </View>
      </Pressable>
      {checked && !!children && <View style={styles.children}>{children}</View>}
    </View>
  );
}
