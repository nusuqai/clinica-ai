import { View } from 'react-native';
import Text from '@/components/shared/ui/Text/Base';
import Icon from '@/components/shared/ui/Icon';
import Button from '@/components/shared/ui/Button';
import { EmptyStateProps } from './types';
import styles from './styles';

/** Shown when a list or section has nothing to show yet. */
export default function EmptyState({
  icon = 'archive',
  title,
  description,
  action,
  isCompact = false,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, isCompact && styles.compact]}>
      <View style={[styles.iconChip, isCompact && styles.iconChipCompact]}>
        <Icon name={icon} size={isCompact ? 20 : 28} color="caption" />
      </View>
      <Text variant={isCompact ? 'md' : 'lg'} isCentered>
        {title}
      </Text>
      {!!description && (
        <Text variant="sm" color="caption" isCentered>
          {description}
        </Text>
      )}
      {!!action && (
        <View style={styles.action}>
          <Button title={action.title} size="md" variant="outlined" onPress={action.onPress} />
        </View>
      )}
    </View>
  );
}
