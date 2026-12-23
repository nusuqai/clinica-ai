import { View } from 'react-native';
import { IconButton, Text } from '@/components/shared/ui';
import { RepeatRowProps } from './types';
import styles from './styles';

/** One removable row of a repeating group (procedures, prescriptions). */
export default function RepeatRow({ title, onRemove, children }: RepeatRowProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text variant="sm" fontFamily="font700" color="body" autoTranslate={false}>
          {title}
        </Text>
        <IconButton icon="trash2" tone="danger" accessibilityLabel="DELETE" onPress={onRemove} />
      </View>
      {children}
    </View>
  );
}
