import { t } from 'i18next';
import { IconButton, ListRow } from '@/components/shared/ui';
import { OFFER_STATUS_META } from '../../constants';
import { branchesSummary, offerPeriod, offerTargetsSummary, offerValueSummary } from '../../utils';
import RowBadges from '../RowBadges';
import { OfferRowProps } from './types';

/** One offer: value, what it targets, its period, usage and branches. */
export default function OfferRow({ offer, onPress, onMore }: OfferRowProps) {
  const status = OFFER_STATUS_META[offer.status];

  return (
    <ListRow
      isCard
      title={offer.name}
      subtitle={`${offerValueSummary(offer)} · ${offerTargetsSummary(offer)}`}
      meta={`${offerPeriod(offer)} · ${branchesSummary(offer.allBranches, offer.branchNames)}`}
      showChevron={false}
      onPress={onPress}
      footer={
        <RowBadges
          badges={[
            { label: status.label, tone: status.tone },
            { label: offer.label, tone: 'primary', autoTranslate: false },
            offer.usedCount > 0 && {
              label: t('OFFER_USED_TIMES', { count: offer.usedCount }),
              tone: 'neutral',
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
