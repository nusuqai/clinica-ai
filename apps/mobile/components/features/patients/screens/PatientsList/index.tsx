import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { useGetPatientsInfiniteQuery } from '@/apis/services/patients';
import { ListScreen, TabScreenHeader, TAB_LIST_CONTENT_STYLE } from '@/components/shared/layout';
import { EmptyState, ErrorState, FAB, ListSkeleton, SearchBar } from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useInfiniteList from '@/hooks/useInfiniteList';
import useSession from '@/hooks/useSession';
import PatientRow from '../../components/PatientRow';
import styles from './styles';

/** Patients tab (admin/staff: the clinic's patients; doctor: patients they treated). */
export default function PatientsList() {
  const router = useRouter();
  const { isDoctor, can } = useSession();
  const [search, setSearch] = useState('');
  const list = useInfiniteList(useGetPatientsInfiniteQuery({ search: search || undefined }));

  const subtitle =
    list.total !== undefined ? `${list.total} ${t('PATIENTS_COUNT_SUFFIX')}` : undefined;

  return (
    <ListScreen
      header={
        <TabScreenHeader title="PATIENTS_TITLE" subtitle={subtitle} autoTranslate={!subtitle}>
          <View style={styles.search}>
            <SearchBar placeholder="SEARCH_PATIENTS_PLACEHOLDER" onSearch={setSearch} />
          </View>
        </TabScreenHeader>
      }
      floating={
        can('patients') ? (
          <FAB
            label="ADD_PATIENT"
            icon="userPlus"
            isAboveTabBar
            onPress={() => router.push('/patients/new')}
          />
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
          contentContainerStyle={TAB_LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton />}
          EmptyComponent={
            search ? (
              <EmptyState icon="search" title="NO_MATCHING_PATIENTS" />
            ) : (
              <EmptyState
                icon="users"
                title="NO_PATIENTS_TITLE"
                description={
                  isDoctor ? 'NO_PATIENTS_DOCTOR_DESCRIPTION' : 'NO_PATIENTS_DESCRIPTION'
                }
              />
            )
          }
          renderItem={({ item }) => (
            <PatientRow
              patient={item}
              showLastAppointment={isDoctor}
              onPress={() => router.push({ pathname: '/patients/[id]', params: { id: item.id } })}
            />
          )}
        />
      )}
    </ListScreen>
  );
}
