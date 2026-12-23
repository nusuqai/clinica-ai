import { TouchableOpacity, View } from 'react-native';
import { Icon, Text } from '@/components/shared/ui';
import { SectionCardProps } from './types';
import styles from './styles';

/** Titled card that groups one section of a detail or form screen. */
export default function SectionCard({
  title,
  subtitle,
  action,
  children,
  isFlush,
}: SectionCardProps) {
  return (
    <View style={[styles.card, isFlush && styles.flush]}>
      {(!!title || !!action) && (
        <View style={[styles.header, isFlush && styles.headerFlush]}>
          <View style={styles.titleBlock}>
            {!!title && <Text variant="lg">{title}</Text>}
            {!!subtitle && (
              <Text variant="sm" color="caption">
                {subtitle}
              </Text>
            )}
          </View>
          {!!action && (
            <TouchableOpacity style={styles.action} onPress={action.onPress} hitSlop={8}>
              {!!action.icon && <Icon name={action.icon} size={16} color="action" />}
              <Text variant="sm" fontFamily="font700" color="primary">
                {action.title}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      {children}
    </View>
  );
}
