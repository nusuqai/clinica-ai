import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { OperationListFilter } from '@/apis/services/operations/types';
import {
  useGetOperationCountsQuery,
  useGetOperationsInfiniteQuery,
} from '@/apis/services/operations';
import { LIST_CONTENT_STYLE, ListScreen, ScreenWrapper } from '@/components/shared/layout';
import {
  ChipGroup,
  EmptyState,
  ErrorState,
  FAB,
  ListSkeleton,
  SearchBar,
  SegmentedControl,
} from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useInfiniteList from '@/hooks/useInfiniteList';
import useSession from '@/hooks/useSession';
import OperationRow from '../../components/OperationRow';
import { LIST_FILTERS } from '../../constants';
import styles from './styles';

type Timeframe = 'UPCOMING' | 'PAST';

const TIMEFRAME_OPTIONS: { value: Timeframe; label: string }[] = [
  { value: 'UPCOMING', label: 'OPS_UPCOMING' },
  { value: 'PAST', label: 'OPS_PAST' },
];

/**
 * Operations. Staff with `operations`: status tabs with counts, search, new case.
 * Doctors: read-only list of their own cases (upcoming / past).
 */
export default function OperationsList() {
  const router = useRouter();
  const { isDoctor, can } = useSession();
  const canManage = can('operations');
  const hasAccess = canManage || isDoctor;
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OperationListFilter>('OPEN');
  const [timeframe, setTimeframe] = useState<Timeframe>('UPCOMING');
  const searchParam = search || undefined;

  const list = useInfiniteList(
    useGetOperationsInfiniteQuery(
      isDoctor ? { timeframe, search: searchParam } : { filter, search: searchParam },
      { skip: !hasAccess }
    )
  );
  const { data: counts } = useGetOperationCountsQuery(
    { search: searchParam },
    { skip: !canManage || isDoctor }
  );

  if (!hasAccess) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="OPS_NO_ACCESS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  const chipOptions = LIST_FILTERS.map((option) => ({ ...option, count: counts?.[option.value] }));

  return (
    <ListScreen
      header={
        <View style={styles.header}>
          <SearchBar placeholder="OPS_SEARCH_PLACEHOLDER" onSearch={setSearch} />
          {isDoctor ? (
            <SegmentedControl
              options={TIMEFRAME_OPTIONS}
              value={timeframe}
              onChange={setTimeframe}
            />
          ) : (
            <ChipGroup options={chipOptions} value={filter} onChange={setFilter} />
          )}
        </View>
      }
      floating={
        canManage && !isDoctor ? (
          <FAB label="OPS_NEW" icon="plus" onPress={() => router.push('/operations/new')} />
        ) : undefined
      }
    >
      {list.isError ? (
        <ErrorState onRetry={list.refresh} />
      ) : (
        <FlashList
          data={list.items}
          isLoading={list.isLoading}
          isLoadingMore={list.isLoadingMore}
          isRefreshing={list.isRefreshing}
          onRefresh={list.refresh}
          onEndReached={list.loadMore}
          gap={Spacing.x3}
          contentContainerStyle={LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton hasAvatar={false} />}
          EmptyComponent={
            search ? (
              <EmptyState icon="search" title="OPS_NO_MATCHES" />
            ) : (
              <EmptyState
                icon="syringe"
                title={isDoctor ? 'OPS_DOCTOR_EMPTY_TITLE' : 'OPS_EMPTY_TITLE'}
                description={isDoctor ? 'OPS_DOCTOR_EMPTY_DESCRIPTION' : 'OPS_EMPTY_DESCRIPTION'}
              />
            )
          }
          renderItem={({ item }) => (
            <OperationRow
              operation={item}
              onPress={() => router.push({ pathname: '/operations/[id]', params: { id: item.id } })}
            />
          )}
        />
      )}
    </ListScreen>
  );
}
