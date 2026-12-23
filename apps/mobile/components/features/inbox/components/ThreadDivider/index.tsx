import { View } from 'react-native';
import { Icon, Text } from '@/components/shared/ui';
import { ThreadDividerProps } from './types';
import styles from './styles';

/** Day separator ("اليوم") or a "new session" marker in the thread. */
export default function ThreadDivider({ label, variant }: ThreadDividerProps) {
  if (variant === 'day') {
    return (
      <View style={styles.row} accessibilityRole="header">
        <View style={styles.pill}>
          <Text variant="xsm" color="body" fontFamily="font600" autoTranslate={false}>
            {label}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <View style={styles.line} />
      <View style={styles.session}>
        <Icon name="refreshCw" size={12} color="caption" />
        <Text variant="xsm" color="caption" autoTranslate={false}>
          {label}
        </Text>
      </View>
      <View style={styles.line} />
    </View>
  );
}
