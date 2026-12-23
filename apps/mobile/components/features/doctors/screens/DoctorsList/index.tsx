import { useState } from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { t } from 'i18next';
import { useGetDoctorsInfiniteQuery } from '@/apis/services/doctors';
import { LIST_CONTENT_STYLE, ListScreen } from '@/components/shared/layout';
import {
  ChipGroup,
  ChipOption,
  EmptyState,
  ErrorState,
  FAB,
  IconButton,
  ListSkeleton,
  SearchBar,
} from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useInfiniteList from '@/hooks/useInfiniteList';
import useSession from '@/hooks/useSession';
import DoctorFilters from '../../components/DoctorFilters';
import { DoctorFiltersValue } from '../../components/DoctorFilters/types';
import DoctorRow from '../../components/DoctorRow';
import useDoctorActions from '../../hooks/useDoctorActions';
import styles from './styles';

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

const STATUS_OPTIONS: ChipOption<StatusFilter>[] = [
  { value: 'ALL', label: 'ALL' },
  { value: 'ACTIVE', label: 'ACTIVE' },
  { value: 'INACTIVE', label: 'INACTIVE' },
];

/** Doctors of the clinic: search, status / specialty / branch filters, row actions. */
export default function DoctorsList() {
  const router = useRouter();
  const { user, can } = useSession();
  const isSolo = user?.clinic.kind === 'SOLO_DOCTOR';
  const canManage = can('doctors');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [filters, setFilters] = useState<DoctorFiltersValue>({ specialtyId: '', branchId: '' });
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const { open: openActions } = useDoctorActions();

  const list = useInfiniteList(
    useGetDoctorsInfiniteQuery(
      {
        search: search || undefined,
        isActive: status === 'ALL' ? undefined : status === 'ACTIVE',
        specialtyId: filters.specialtyId || undefined,
        branchId: filters.branchId || undefined,
      },
      { skip: !canManage }
    )
  );

  const isFiltered = !!search || status !== 'ALL' || !!filters.specialtyId || !!filters.branchId;
  const hasFilterValues = !!filters.specialtyId || !!filters.branchId;
  // A single-doctor clinic can only have one doctor.
  const canAdd = canManage && !(isSolo && (list.total ?? list.items.length) >= 1);

  if (!canManage) {
    return (
      <ListScreen>
        <EmptyState icon="lock" title="DOCTORS_NO_PERMISSION" />
      </ListScreen>
    );
  }

  return (
    <ListScreen
      header={
        <View style={styles.header}>
          <Stack.Screen options={{ title: t(isSolo ? 'DOCTORS_SOLO_TITLE' : 'DOCTORS_TITLE') }} />
          {!isSolo && (
            <>
              <View style={styles.searchRow}>
                <View style={styles.search}>
                  <SearchBar placeholder="DOCTORS_SEARCH_PLACEHOLDER" onSearch={setSearch} />
                </View>
                <IconButton
                  icon="funnel"
                  tone={hasFilterValues || isFiltersOpen ? 'primary' : 'default'}
                  accessibilityLabel="DOCTORS_FILTERS"
                  onPress={() => setIsFiltersOpen((value) => !value)}
                />
              </View>
              {isFiltersOpen && <DoctorFilters value={filters} onChange={setFilters} />}
              <View style={styles.chips}>
                <ChipGroup options={STATUS_OPTIONS} value={status} onChange={setStatus} />
              </View>
            </>
          )}
        </View>
      }
      floating={
        canAdd ? (
          <FAB label="DOCTORS_ADD" icon="userPlus" onPress={() => router.push('/doctors/new')} />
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
          LoadingComponent={<ListSkeleton />}
          EmptyComponent={
            isFiltered ? (
              <EmptyState icon="search" title="DOCTORS_NO_MATCHING" />
            ) : (
              <EmptyState
                icon="stethoscope"
                title="DOCTORS_EMPTY_TITLE"
                description="DOCTORS_EMPTY_DESCRIPTION"
                action={
                  canAdd
                    ? { title: 'DOCTORS_ADD', onPress: () => router.push('/doctors/new') }
                    : undefined
                }
              />
            )
          }
          renderItem={({ item }) => (
            <DoctorRow
              doctor={item}
              onPress={() => router.push({ pathname: '/doctors/[id]', params: { id: item.id } })}
              onMorePress={() => openActions(item)}
            />
          )}
        />
      )}
    </ListScreen>
  );
}
