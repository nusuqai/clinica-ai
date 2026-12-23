import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useGetAvailabilityRulesQuery, useGetDoctorQuery } from '@/apis/services/doctors';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  ChipGroup,
  ChipOption,
  EmptyState,
  Icon,
  IconButton,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import useSession from '@/hooks/useSession';
import AvailabilityRulesPanel from '../../components/AvailabilityRulesPanel';
import AvailableSlotsPanel from '../../components/AvailableSlotsPanel';
import DoctorAppointmentsTab from '../../components/DoctorAppointmentsTab';
import DoctorHeaderCard from '../../components/DoctorHeaderCard';
import DoctorServicesTab from '../../components/DoctorServicesTab';
import QueuePanel from '../../components/QueuePanel';
import { QUEUE_MODES } from '../../constants';
import useDoctorActions from '../../hooks/useDoctorActions';
import styles from './styles';

export type DoctorTab = 'appointments' | 'services' | 'rules' | 'slots' | 'queue';

const TAB_LABELS: Record<DoctorTab, string> = {
  appointments: 'DOCTORS_TAB_APPOINTMENTS',
  services: 'DOCTORS_TAB_SERVICES',
  rules: 'DOCTORS_TAB_RULES',
  slots: 'DOCTORS_TAB_SLOTS',
  queue: 'DOCTORS_TAB_QUEUE',
};

/** Doctor profile with tabs: appointments, services, availability rules, slots, queue. */
export default function DoctorDetail() {
  const router = useRouter();
  const { id, tab, isNew } = useLocalSearchParams<{
    id: string;
    tab?: DoctorTab;
    isNew?: string;
  }>();
  const { can } = useSession();
  const canManage = can('doctors');
  const { data: doctor, isLoading, isError, refetch } = useGetDoctorQuery(id, { skip: !canManage });
  const rulesQuery = useGetAvailabilityRulesQuery(id, { skip: !canManage });
  const [activeTab, setActiveTab] = useState<DoctorTab>(tab ?? 'appointments');
  const [isNoticeVisible, setIsNoticeVisible] = useState(isNew === '1');
  const { open: openActions } = useDoctorActions({
    canView: false,
    onDeleted: () => router.back(),
  });

  const hasQueue = !!rulesQuery.data?.some(
    (rule) => rule.isActive && QUEUE_MODES.includes(rule.mode)
  );
  const tabOptions = useMemo<ChipOption<DoctorTab>[]>(
    () =>
      (['appointments', 'services', 'rules', 'slots', 'queue'] as DoctorTab[])
        .filter((value) => value !== 'queue' || hasQueue)
        .map((value) => ({ value, label: TAB_LABELS[value] })),
    [hasQueue]
  );
  const visibleTab = activeTab === 'queue' && !hasQueue ? 'appointments' : activeTab;

  if (!canManage) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState icon="lock" title="DOCTORS_NO_PERMISSION" />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable>
      <Stack.Screen
        options={{
          title: doctor?.fullName,
          headerRight: doctor
            ? () => (
                <IconButton
                  icon="ellipsisVertical"
                  accessibilityLabel="MORE_ACTIONS"
                  onPress={() => openActions(doctor)}
                />
              )
            : undefined,
        }}
      />

      {isNoticeVisible && (
        <View style={styles.notice}>
          <Icon name="circleCheck" size={18} color="success" />
          <Text variant="sm" color="success" style={styles.noticeText}>
            DOCTORS_CREATED_NEXT_STEP
          </Text>
          <IconButton
            icon="closeIcon"
            accessibilityLabel="CLOSE"
            onPress={() => setIsNoticeVisible(false)}
          />
        </View>
      )}

      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={3} variant="row" />}
      >
        {!!doctor && (
          <>
            <DoctorHeaderCard doctor={doctor} />
            <View style={styles.tabs}>
              <ChipGroup options={tabOptions} value={visibleTab} onChange={setActiveTab} />
            </View>
            {visibleTab === 'appointments' && <DoctorAppointmentsTab doctorId={doctor.id} />}
            {visibleTab === 'services' && <DoctorServicesTab doctorId={doctor.id} />}
            {visibleTab === 'rules' && (
              <AvailabilityRulesPanel doctorId={doctor.id} canManage={canManage} />
            )}
            {visibleTab === 'slots' && (
              <AvailableSlotsPanel doctorId={doctor.id} canManage={canManage} />
            )}
            {visibleTab === 'queue' && <QueuePanel doctorId={doctor.id} canManage={canManage} />}
          </>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
