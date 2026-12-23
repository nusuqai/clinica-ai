import { View } from 'react-native';
import Text from '@/components/shared/ui/Text/Base';
import Switch from '@/components/shared/ui/Switch';
import { SwitchRowProps } from './types';
import styles from './styles';

/** Label (+ description) with a switch at the end. Settings and form toggles. */
export default function SwitchRow({
  label,
  description,
  value,
  onValueChange,
  disabled,
}: SwitchRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text variant="md" fontFamily="font500">
          {label}
        </Text>
        {!!description && (
          <Text variant="sm" color="caption">
            {description}
          </Text>
        )}
      </View>
      <Switch value={value} onValueChange={onValueChange} disabled={disabled} />
    </View>
  );
}
