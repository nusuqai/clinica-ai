import { View } from 'react-native';
import { ChipGroup, Input, Text } from '@/components/shared/ui';
import { VALIDITY_PRESETS } from '../../constants';
import { ValidityDaysFieldProps } from './types';
import styles from './styles';

/** Validity in days: preset chips (month … year) or any custom number. */
export default function ValidityDaysField({ value, onChange, error }: ValidityDaysFieldProps) {
  return (
    <View style={styles.container}>
      <Text variant="sm" color="body">
        PKG_VALIDITY
      </Text>
      <ChipGroup
        isScrollable={false}
        options={VALIDITY_PRESETS.map((preset) => ({
          value: String(preset.days),
          label: preset.label,
        }))}
        value={value.trim()}
        onChange={onChange}
      />
      <Input
        value={value}
        onChangeText={onChange}
        placeholder="PKG_VALIDITY_CUSTOM_PLACEHOLDER"
        keyboardType="number-pad"
        error={error}
        suffix={
          <Text variant="sm" color="caption">
            DAYS
          </Text>
        }
      />
    </View>
  );
}
