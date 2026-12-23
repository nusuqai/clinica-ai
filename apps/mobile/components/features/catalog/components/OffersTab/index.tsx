import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { OfferStatus } from '@/apis/@types/common';
import { useGetOffersQuery } from '@/apis/services/catalog';
import { LIST_CONTENT_STYLE } from '@/components/shared/layout';
import {
  ChipGroup,
  ChipOption,
  EmptyState,
  ErrorState,
  FAB,
  ListSkeleton,
  Text,
} from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import { OFFER_STATUSES, OFFER_STATUS_META } from '../../constants';
import useOfferActions from '../../hooks/useOfferActions';
import OfferRow from '../OfferRow';
import styles from './styles';

type StatusFilter = 'ALL' | OfferStatus;

/** Offers with a status filter; the status is derived from isActive + dates. */
export default function OffersTab() {
  const router = useRouter();
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const { data, isLoading, isError, isFetching, refetch } = useGetOffersQuery();
  const { edit, openActions } = useOfferActions();
  const offers = useMemo(() => data ?? [], [data]);

  const filterOptions = useMemo<ChipOption<StatusFilter>[]>(
    () => [
      { value: 'ALL', label: 'ALL', count: offers.length },
      ...OFFER_STATUSES.map((status) => ({
        value: status,
        label: OFFER_STATUS_META[status].label,
        count: offers.filter((offer) => offer.status === status).length,
      })),
    ],
    [offers]
  );

  const shown = filter === 'ALL' ? offers : offers.filter((offer) => offer.status === filter);
  const liveCount = offers.filter((offer) => offer.status === 'ACTIVE').length;

  return (
    <View style={styles.container}>
      {!!data && (
        <View style={styles.toolbar}>
          <Text variant="sm" color="caption" autoTranslate={false} style={styles.summary}>
            {t('OFFER_SUMMARY', { count: offers.length, live: liveCount })}
          </Text>
          <ChipGroup options={filterOptions} value={filter} onChange={setFilter} />
        </View>
      )}

      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlashList
          data={shown}
          isLoading={isLoading}
          isRefreshing={isFetching && !isLoading}
          onRefresh={refetch}
          gap={Spacing.x3}
          contentContainerStyle={LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton hasAvatar={false} />}
          EmptyComponent={
            filter === 'ALL' ? (
              <EmptyState
                icon="ticketPercent"
                title="OFFER_EMPTY_TITLE"
                description="OFFER_EMPTY_DESCRIPTION"
              />
            ) : (
              <EmptyState icon="funnel" title="OFFER_EMPTY_FILTERED" />
            )
          }
          renderItem={({ item }) => (
            <OfferRow offer={item} onPress={() => edit(item)} onMore={() => openActions(item)} />
          )}
        />
      )}
      <FAB label="OFFER_ADD" icon="plus" onPress={() => router.push('/catalog/offers/new')} />
    </View>
  );
}
