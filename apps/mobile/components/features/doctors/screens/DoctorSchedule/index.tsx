import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useGetAvailabilityRulesQuery } from '@/apis/services/doctors';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { EmptyState, SegmentedControl, Text } from '@/components/shared/ui';
import useSession from '@/hooks/useSession';
import AvailabilityRulesPanel from '../../components/AvailabilityRulesPanel';
import AvailableSlotsPanel from '../../components/AvailableSlotsPanel';
import QueuePanel from '../../components/QueuePanel';
import { QUEUE_MODES } from '../../constants';
import styles from './styles';

type ScheduleView = 'rules' | 'slots' | 'queue';

/** Doctor's "Schedule" tab: their own availability rules, generated slots and queue. */
export default function DoctorSchedule() {
  const { user } = useSession();
  const doctorId = user?.doctorId ?? '';
  const rulesQuery = useGetAvailabilityRulesQuery(doctorId, { skip: !doctorId });
  const [view, setView] = useState<ScheduleView>('slots');

  const hasQueue = !!rulesQuery.data?.some(
    (rule) => rule.isActive && QUEUE_MODES.includes(rule.mode)
  );
  const options = useMemo(
    () => [
      { value: 'rules' as const, label: 'DOCTORS_TAB_RULES' },
      { value: 'slots' as const, label: 'DOCTORS_TAB_SLOTS' },
      ...(hasQueue ? [{ value: 'queue' as const, label: 'DOCTORS_TAB_QUEUE' }] : []),
    ],
    [hasQueue]
  );
  const visibleView = view === 'queue' && !hasQueue ? 'slots' : view;

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <View style={styles.header}>
        <Text variant="H2">SCHEDULE_MY_TITLE</Text>
        <Text variant="sm" color="caption">
          SCHEDULE_MY_SUBTITLE
        </Text>
      </View>

      {!doctorId ? (
        <EmptyState
          icon="calendarX"
          title="SCHEDULE_NO_DOCTOR_PROFILE"
          description="SCHEDULE_NO_DOCTOR_PROFILE_DESCRIPTION"
        />
      ) : (
        <>
          <SegmentedControl options={options} value={visibleView} onChange={setView} />
          {visibleView === 'rules' && <AvailabilityRulesPanel doctorId={doctorId} canManage />}
          {visibleView === 'slots' && <AvailableSlotsPanel doctorId={doctorId} canManage />}
          {visibleView === 'queue' && <QueuePanel doctorId={doctorId} canManage />}
        </>
      )}
    </ScreenWrapper>
  );
}
