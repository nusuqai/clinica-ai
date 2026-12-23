import { Fragment } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { useGetDoctorDashboardQuery } from '@/apis/services/dashboard';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Badge,
  EmptyState,
  ErrorState,
  ListRow,
  ListSkeleton,
  StatCard,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import useSession from '@/hooks/useSession';
import { formatDayDate, formatNumber, formatTimeRange } from '@/utils/format';
import HomeHeader from '../../components/HomeHeader';
import MenuSection from '../../components/MenuSection';
import styles from './styles';

/** Doctor home: today's numbers, upcoming appointments, quick links. */
export default function DoctorHome() {
  const router = useRouter();
  const { user } = useSession();
  const { data, isLoading, isError, refetch } = useGetDoctorDashboardQuery();

  const firstName = data?.firstName ?? user?.fullName.split(' ')[0] ?? '';
  const value = (count?: number) =>
    isLoading || count === undefined ? undefined : formatNumber(count);

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <HomeHeader title={`${t('HELLO')}، ${firstName} 👋`} subtitle="DOCTOR_DASHBOARD_SUBTITLE" />

      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <Fragment>
          <View style={styles.grid}>
            <StatCard
              label="STAT_TODAY_APPOINTMENTS"
              value={value(data?.todayAppointments)}
              icon="calendarDays"
            />
            <StatCard
              label="STAT_WAITING"
              value={value(data?.waiting)}
              icon="hourglass"
              tone="warning"
            />
            <StatCard
              label="APPOINTMENT_STATUS_COMPLETED"
              value={value(data?.completed)}
              icon="circleCheck"
              tone="success"
            />
            <StatCard
              label="STAT_TOTAL_PATIENTS"
              value={value(data?.totalPatients)}
              icon="users"
              tone="info"
            />
          </View>

          <SectionCard
            title="UPCOMING_APPOINTMENTS"
            action={{ title: 'VIEW_ALL', onPress: () => router.push('/doctor/appointments') }}
          >
            {isLoading ? (
              <ListSkeleton rows={3} variant="row" />
            ) : data?.upcoming.length ? (
              data.upcoming.map((appointment, index) => (
                <Fragment key={appointment.id}>
                  {index > 0 && <View style={styles.divider} />}
                  <ListRow
                    title={appointment.patientName}
                    subtitle={formatDayDate(appointment.date)}
                    meta={
                      appointment.startTime
                        ? formatTimeRange(appointment.startTime, appointment.endTime)
                        : appointment.orderNumber
                          ? `${t('QUEUE_NUMBER')} ${appointment.orderNumber}`
                          : undefined
                    }
                    trailing={
                      <Badge
                        label={APPOINTMENT_STATUS_META[appointment.status].label}
                        tone={APPOINTMENT_STATUS_META[appointment.status].tone}
                      />
                    }
                    onPress={() =>
                      router.push({
                        pathname: '/appointments/[id]',
                        params: { id: appointment.id },
                      })
                    }
                  />
                </Fragment>
              ))
            ) : (
              <EmptyState isCompact icon="calendarDays" title="NO_UPCOMING_APPOINTMENTS" />
            )}
          </SectionCard>
        </Fragment>
      )}

      <MenuSection
        group={{
          title: 'QUICK_ACCESS',
          items: [
            {
              key: 'appointments',
              label: 'MANAGE_APPOINTMENTS',
              icon: 'calendarDays',
              href: '/doctor/appointments',
            },
            { key: 'schedule', label: 'NAV_SCHEDULE', icon: 'clock', href: '/doctor/schedule' },
            { key: 'patients', label: 'PATIENTS_LIST', icon: 'users', href: '/doctor/patients' },
          ],
        }}
      />
    </ScreenWrapper>
  );
}
