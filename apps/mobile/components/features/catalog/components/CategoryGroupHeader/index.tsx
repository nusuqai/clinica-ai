import { Pressable, View } from 'react-native';
import { t } from 'i18next';
import { Badge, Icon, Text } from '@/components/shared/ui';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import { CategoryGroupHeaderProps } from './types';
import styles from './styles';

/** Collapsible header of one category group in the services list. */
export default function CategoryGroupHeader({
  name,
  count,
  isActive,
  isCollapsed,
  onToggle,
}: CategoryGroupHeaderProps) {
  return (
    <Pressable
      style={styles.header}
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityState={{ expanded: !isCollapsed }}
      accessibilityLabel={name}
    >
      {isCollapsed ? (
        <View style={GLOBAL_STYLES.flipInArabic}>
          <Icon name="chevronRight" size={18} color="caption" />
        </View>
      ) : (
        <Icon name="chevronDown" size={18} color="caption" />
      )}
      <Text variant="md" fontFamily="font700" autoTranslate={false} style={styles.title}>
        {name}
      </Text>
      {!isActive && <Badge label="CATALOG_CATEGORY_DISABLED" tone="neutral" size="sm" />}
      <Text variant="xsm" color="caption" autoTranslate={false}>
        {`${count} ${t('CATALOG_SERVICES_SUFFIX')}`}
      </Text>
    </Pressable>
  );
}
