import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { APPOINTMENT_STATUSES, AppointmentStatus } from '@/apis/@types/common';
import {
  useGetAppointmentCountsQuery,
  useGetAppointmentsInfiniteQuery,
} from '@/apis/services/appointments';
import { ListScreen, TabScreenHeader, TAB_LIST_CONTENT_STYLE } from '@/components/shared/layout';
import {
  ChipGroup,
  EmptyState,
  ErrorState,
  IconButton,
  ListSkeleton,
  SearchBar,
} from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import useInfiniteList from '@/hooks/useInfiniteList';
import AppointmentCard from '../../components/AppointmentCard';
import AppointmentFilters from '../../components/AppointmentFilters';
import { AppointmentFilterValues } from '../../components/AppointmentFilters/types';
import useAppointmentActions from '../../hooks/useAppointmentActions';
import styles from './styles';

type StatusFilter = AppointmentStatus | 'ALL';

/** Doctor's appointments tab (the backend returns only the doctor's own). */
export default function DoctorAppointments() {
  const router = useRouter();
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<AppointmentFilterValues>({});
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const { openActions } = useAppointmentActions();

  const params = { date: filters.date, search: search || undefined };
  const counts = useGetAppointmentCountsQuery(params);
  const list = useInfiniteList(
    useGetAppointmentsInfiniteQuery({ ...params, status: status === 'ALL' ? undefined : status })
  );

  const subtitle =
    counts.data !== undefined ? t('APPT_COUNT', { count: counts.data.total }) : undefined;

  const statusOptions = [
    { value: 'ALL' as StatusFilter, label: 'ALL', count: counts.data?.total },
    ...APPOINTMENT_STATUSES.map((value) => ({
      value: value as StatusFilter,
      label: APPOINTMENT_STATUS_META[value].label,
      count: counts.data?.[value],
    })),
  ];

  return (
    <ListScreen
      header={
        <TabScreenHeader
          title={t('APPT_MY_TITLE')}
          subtitle={subtitle}
          autoTranslate={false}
          actions={
            <IconButton
              icon="calendarDays"
              tone={filters.date ? 'primary' : 'default'}
              accessibilityLabel="DATE"
              onPress={() => setIsFiltersOpen((isOpen) => !isOpen)}
            />
          }
        >
          <View style={styles.search}>
            <SearchBar placeholder="APPT_SEARCH_PLACEHOLDER" onSearch={setSearch} />
          </View>
          {isFiltersOpen && <AppointmentFilters value={filters} onChange={setFilters} isDateOnly />}
          <View style={styles.chips}>
            <ChipGroup options={statusOptions} value={status} onChange={setStatus} />
          </View>
        </TabScreenHeader>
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
          contentContainerStyle={TAB_LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton hasAvatar={false} />}
          EmptyComponent={
            <EmptyState
              icon={search || filters.date ? 'search' : 'calendarDays'}
              title="APPT_EMPTY"
              description={search || filters.date ? 'APPT_EMPTY_FILTERED' : undefined}
            />
          }
          renderItem={({ item }) => (
            <AppointmentCard
              appointment={item}
              showPatientNotes
              onPress={() =>
                router.push({ pathname: '/appointments/[id]', params: { id: item.id } })
              }
              onActions={() =>
                openActions(
                  {
                    id: item.id,
                    status: item.status,
                    patientName: item.patient.fullName,
                    doctorNotes: item.doctorNotes,
                  },
                  { hasNotes: true, hasDetails: true }
                )
              }
            />
          )}
        />
      )}
    </ListScreen>
  );
}
