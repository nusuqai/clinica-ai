import { Fragment } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { useGetAdminDashboardQuery } from '@/apis/services/dashboard';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { EmptyState, ErrorState, ListSkeleton, StatCard } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import { formatNumber } from '@/utils/format';
import { hasAnyPermission } from '@/utils/permissions';
import AiUnitsCard from '../../components/AiUnitsCard';
import ActivityRow from '../../components/ActivityRow';
import HomeHeader from '../../components/HomeHeader';
import MenuSection from '../../components/MenuSection';
import { PERMISSION_SHORTCUTS } from '../../menu';
import styles from './styles';

/**
 * Admin/staff home. With the `reports` permission it shows the clinic overview;
 * without it, shortcuts to the areas the member can work in.
 */
export default function AdminHome() {
  const router = useRouter();
  const { user, can } = useSession();
  const canSeeOverview = can('reports');
  const { data, isLoading, isError, refetch } = useGetAdminDashboardQuery(undefined, {
    skip: !canSeeOverview,
  });

  const greeting = `${t('WELCOME_BACK')}، ${user?.fullName.split(' ')[0] ?? ''}`;

  if (!canSeeOverview) {
    const shortcuts = PERMISSION_SHORTCUTS.filter(
      (item) => !item.permissions || hasAnyPermission(user, item.permissions)
    );
    return (
      <ScreenWrapper variant="main" isScrollable style={styles.screen}>
        <HomeHeader title={greeting} subtitle="DASHBOARD_SUBTITLE" />
        {shortcuts.length ? (
          <MenuSection group={{ title: 'QUICK_ACCESS', items: shortcuts }} />
        ) : (
          <EmptyState
            icon="shieldCheck"
            title="NO_PERMISSIONS_TITLE"
            description="NO_PERMISSIONS_DESCRIPTION"
          />
        )}
      </ScreenWrapper>
    );
  }

  const stats = [
    {
      key: 'users',
      label: 'STAT_TOTAL_USERS',
      value: data?.totalUsers,
      icon: 'users',
      tone: 'primary',
    },
    {
      key: 'doctors',
      label: 'STAT_DOCTORS',
      value: data?.doctors,
      icon: 'stethoscope',
      tone: 'info',
    },
    {
      key: 'appointments',
      label: 'STAT_TOTAL_APPOINTMENTS',
      value: data?.totalAppointments,
      icon: 'calendarDays',
      tone: 'primary',
    },
    {
      key: 'conversations',
      label: 'STAT_CONVERSATIONS',
      value: data?.conversations,
      icon: 'messageSquare',
      tone: 'info',
    },
    {
      key: 'pending',
      label: 'APPOINTMENT_STATUS_PENDING',
      value: data?.pending,
      icon: 'hourglass',
      tone: 'warning',
    },
    {
      key: 'confirmed',
      label: 'APPOINTMENT_STATUS_CONFIRMED',
      value: data?.confirmed,
      icon: 'calendarCheck',
      tone: 'info',
    },
    {
      key: 'cancelled',
      label: 'APPOINTMENT_STATUS_CANCELLED',
      value: data?.cancelled,
      icon: 'calendarX',
      tone: 'danger',
    },
    {
      key: 'completed',
      label: 'APPOINTMENT_STATUS_COMPLETED',
      value: data?.completed,
      icon: 'circleCheck',
      tone: 'success',
    },
  ] as const;

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <HomeHeader title={greeting} subtitle="DASHBOARD_SUBTITLE" />

      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <Fragment>
          {!!data?.aiUnits && <AiUnitsCard units={data.aiUnits} />}

          <View style={styles.grid}>
            {stats
              // null = hidden for branch-limited staff
              .filter((stat) => isLoading || stat.value !== null)
              .map((stat) => (
                <StatCard
                  key={stat.key}
                  label={stat.label}
                  value={
                    isLoading || stat.value === undefined ? undefined : formatNumber(stat.value)
                  }
                  icon={stat.icon}
                  tone={stat.tone}
                  onPress={
                    stat.key === 'conversations' && can('messages')
                      ? () => router.push('/admin/inbox')
                      : stat.key !== 'users' && stat.key !== 'doctors' && can('appointments')
                        ? () => router.push('/admin/appointments')
                        : undefined
                  }
                />
              ))}
          </View>

          <SectionCard title="RECENT_ACTIVITY">
            {isLoading ? (
              <ListSkeleton rows={4} variant="row" />
            ) : data?.recentActivity.length ? (
              data.recentActivity.map((item, index) => (
                <Fragment key={item.id}>
                  {index > 0 && <View style={styles.divider} />}
                  <ActivityRow item={item} />
                </Fragment>
              ))
            ) : (
              <EmptyState isCompact icon="activity" title="NO_ACTIVITY_YET" />
            )}
          </SectionCard>
        </Fragment>
      )}
    </ScreenWrapper>
  );
}
