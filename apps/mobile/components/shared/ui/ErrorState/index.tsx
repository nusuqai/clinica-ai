import { View } from 'react-native';
import Text from '@/components/shared/ui/Text/Base';
import Icon from '@/components/shared/ui/Icon';
import Button from '@/components/shared/ui/Button';
import { ErrorStateProps } from './types';
import styles from './styles';

/** Shown when a request fails, with a retry button. */
export default function ErrorState({
  onRetry,
  title = 'LOAD_ERROR_TITLE',
  isCompact = false,
}: ErrorStateProps) {
  return (
    <View style={[styles.container, isCompact && styles.compact]}>
      <View style={styles.iconChip}>
        <Icon name="circleAlert" size={isCompact ? 20 : 26} color="danger" />
      </View>
      <Text variant={isCompact ? 'md' : 'lg'} isCentered>
        {title}
      </Text>
      <Text variant="sm" color="caption" isCentered>
        LOAD_ERROR_DESCRIPTION
      </Text>
      {!!onRetry && (
        <View style={styles.action}>
          <Button
            title="TRY_AGAIN"
            size="md"
            variant="outlined"
            onPress={() => onRetry()}
            prefix={<Icon name="refreshCw" size={16} color="primary" />}
          />
        </View>
      )}
    </View>
  );
}
