import { View } from 'react-native';
import Text from '@/components/shared/ui/Text/Base';
import Icon from '@/components/shared/ui/Icon';
import { InfoRowProps } from './types';
import styles from './styles';

/** Label/value pair for detail screens. */
export default function InfoRow({ label, value, icon, children, isStacked = false }: InfoRowProps) {
  const isEmpty = value === undefined || value === null || value === '';

  return (
    <View style={[styles.row, isStacked && styles.stacked]}>
      <View style={styles.labelBlock}>
        {!!icon && <Icon name={icon} size={16} color="caption" />}
        <Text variant="sm" color="caption">
          {label}
        </Text>
      </View>
      {children ?? (
        <Text
          variant="md"
          autoTranslate={false}
          style={isStacked ? undefined : styles.value}
          color={isEmpty ? 'caption' : 'heading'}
        >
          {isEmpty ? '—' : String(value)}
        </Text>
      )}
    </View>
  );
}
