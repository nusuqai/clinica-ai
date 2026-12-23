import { View } from 'react-native';
import { Text } from '@/components/shared/ui';
import { TabScreenHeaderProps } from './types';
import styles from './styles';

/** Large title header for tab roots (Home, Appointments, Inbox...). */
export default function TabScreenHeader({
  title,
  subtitle,
  autoTranslate = true,
  actions,
  children,
}: TabScreenHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <View style={styles.titleBlock}>
          <Text variant="H2" autoTranslate={autoTranslate} numberOfLines={1}>
            {title}
          </Text>
          {!!subtitle && (
            <Text variant="sm" color="caption" autoTranslate={autoTranslate} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
        {!!actions && <View style={styles.actions}>{actions}</View>}
      </View>
      {children}
    </View>
  );
}
