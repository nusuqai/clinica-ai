import { ScrollView, TouchableOpacity, View } from 'react-native';
import Text from '@/components/shared/ui/Text/Base';
import { ChipGroupProps } from './types';
import styles from './styles';

/** Single-select pills, used for quick filters (status, tabs inside a screen). */
export default function ChipGroup<T extends string = string>({
  options,
  value,
  onChange,
  isScrollable = true,
}: ChipGroupProps<T>) {
  const chips = options.map((option) => {
    const isActive = option.value === value;
    return (
      <TouchableOpacity
        key={option.value}
        style={[styles.chip, isActive && styles.chipActive]}
        onPress={() => onChange(option.value)}
        accessibilityRole="button"
        accessibilityState={{ selected: isActive }}
      >
        <Text
          variant="sm"
          fontFamily={isActive ? 'font700' : 'font500'}
          color={isActive ? 'onAction' : 'body'}
          autoTranslate={option.autoTranslate ?? true}
        >
          {option.label}
        </Text>
        {option.count !== undefined && (
          <View style={[styles.count, isActive && styles.countActive]}>
            <Text variant="xsm" color={isActive ? 'onAction' : 'caption'} autoTranslate={false}>
              {String(option.count)}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  });

  if (!isScrollable) return <View style={styles.wrap}>{chips}</View>;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {chips}
    </ScrollView>
  );
}
