import { t } from 'i18next';
import { IconButton, ListRow } from '@/components/shared/ui';
import { SERVICE_KIND_LABEL } from '../../constants';
import { branchesSummary, branchNames, servicePriceSummary } from '../../utils';
import RowBadges from '../RowBadges';
import { ServiceRowProps } from './types';

/** One service in the catalog list: price, branches, providers and state badges. */
export default function ServiceRow({ service, onPress, onMore }: ServiceRowProps) {
  const providers = service.providers.length
    ? `${service.providers.length} ${t('CATALOG_PROVIDERS_SUFFIX')}`
    : t('CATALOG_NO_PROVIDERS');

  return (
    <ListRow
      isCard
      title={service.name}
      subtitle={servicePriceSummary(service)}
      meta={`${branchesSummary(service.allBranches, branchNames(service.branches))} · ${providers}`}
      showChevron={false}
      onPress={onPress}
      footer={
        <RowBadges
          badges={[
            { label: SERVICE_KIND_LABEL[service.kind], tone: 'neutral' },
            !service.isActive && { label: 'CATALOG_SERVICE_DISABLED', tone: 'neutral' },
            !service.bookable && { label: 'CATALOG_NOT_BOOKABLE', tone: 'warning' },
          ]}
        />
      }
      trailing={
        <IconButton icon="ellipsisVertical" onPress={onMore} accessibilityLabel="MORE_ACTIONS" />
      }
    />
  );
}
