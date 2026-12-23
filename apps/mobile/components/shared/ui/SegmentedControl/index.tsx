import { TouchableOpacity, View } from 'react-native';
import Text from '@/components/shared/ui/Text/Base';
import { SegmentedControlProps } from './types';
import styles from './styles';

/** Equal-width tabs for switching views inside one screen (2–4 options). */
export default function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <TouchableOpacity
            key={option.value}
            style={[styles.segment, isActive && styles.segmentActive]}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text
              variant="sm"
              fontFamily={isActive ? 'font700' : 'font500'}
              color={isActive ? 'heading' : 'caption'}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
