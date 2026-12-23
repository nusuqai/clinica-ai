import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import TabBar from '@/components/shared/layout/AppTabBar';
import { iconsListType } from '@/@types/mainTypes';
import useSession from '@/hooks/useSession';

const ICONS: Record<string, iconsListType> = {
  home: 'layoutDashboard',
  appointments: 'calendarDays',
  patients: 'users',
  schedule: 'clock',
  more: 'menu',
};

/** Tabs for doctors. */
export default function DoctorTabsLayout() {
  const { user } = useSession();

  if (user && user.role !== 'DOCTOR') return <Redirect href="/admin/home" />;

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} icons={ICONS} />}
      backBehavior="history"
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" options={{ title: 'TAB_HOME' }} />
      <Tabs.Screen name="appointments" options={{ title: 'TAB_APPOINTMENTS' }} />
      <Tabs.Screen name="patients" options={{ title: 'TAB_PATIENTS' }} />
      <Tabs.Screen name="schedule" options={{ title: 'TAB_SCHEDULE' }} />
      <Tabs.Screen name="more" options={{ title: 'TAB_MORE' }} />
    </Tabs>
  );
}
