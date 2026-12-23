import { View } from 'react-native';
import { t } from 'i18next';
import { IconButton, ListRow } from '@/components/shared/ui';
import RowBadges from '../RowBadges';
import { CategoryRowProps } from './types';
import styles from './styles';

/** One category with reorder buttons and a ⋮ menu. */
export default function CategoryRow({
  category,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onMore,
}: CategoryRowProps) {
  const usage = [
    `${category.servicesCount} ${t('CATALOG_SERVICES_SUFFIX')}`,
    category.packagesCount > 0 ? `${category.packagesCount} ${t('CATALOG_PACKAGES_SUFFIX')}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <ListRow
      isCard
      title={category.name}
      subtitle={usage}
      showChevron={false}
      leading={
        <View style={styles.order}>
          <View style={styles.up}>
            <IconButton
              icon="chevronDown"
              onPress={onMoveUp}
              disabled={isFirst}
              accessibilityLabel="CATALOG_MOVE_UP"
            />
          </View>
          <IconButton
            icon="chevronDown"
            onPress={onMoveDown}
            disabled={isLast}
            accessibilityLabel="CATALOG_MOVE_DOWN"
          />
        </View>
      }
      footer={
        <RowBadges
          badges={[!category.isActive && { label: 'CATALOG_CATEGORY_DISABLED', tone: 'neutral' }]}
        />
      }
      trailing={
        <IconButton icon="ellipsisVertical" onPress={onMore} accessibilityLabel="MORE_ACTIONS" />
      }
    />
  );
}
