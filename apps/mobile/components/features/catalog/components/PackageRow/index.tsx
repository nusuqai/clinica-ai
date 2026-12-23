import { t } from 'i18next';
import { IconButton, ListRow } from '@/components/shared/ui';
import { formatMoney } from '@/utils/format';
import { branchesSummary, branchNames } from '../../utils';
import RowBadges from '../RowBadges';
import { PackageRowProps } from './types';

/** One package in the catalog list: price, validity, sales and branches. */
export default function PackageRow({ pkg, onPress, onMore }: PackageRowProps) {
  return (
    <ListRow
      isCard
      title={pkg.name}
      subtitle={`${formatMoney(pkg.price)} · ${t('PKG_VALID_FOR', { count: pkg.validityDays })}`}
      meta={`${pkg.categoryName} · ${branchesSummary(pkg.allBranches, branchNames(pkg.branches))}`}
      showChevron={false}
      onPress={onPress}
      footer={
        <RowBadges
          badges={[
            !pkg.isActive && { label: 'CATALOG_SERVICE_DISABLED', tone: 'neutral' },
            pkg.soldCount > 0 && {
              label: t('PKG_SOLD_TIMES', { count: pkg.soldCount }),
              tone: 'info',
              autoTranslate: false,
            },
          ]}
        />
      }
      trailing={
        <IconButton icon="ellipsisVertical" onPress={onMore} accessibilityLabel="MORE_ACTIONS" />
      }
    />
  );
}
