import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import TabBar from '@/components/shared/layout/AppTabBar';
import { iconsListType } from '@/@types/mainTypes';
import useSession from '@/hooks/useSession';

const ICONS: Record<string, iconsListType> = {
  home: 'layoutDashboard',
  appointments: 'calendarDays',
  inbox: 'messageSquare',
  patients: 'heartPulse',
  more: 'menu',
};

/** Tabs for clinic admins and staff. Tabs the member has no permission for are hidden. */
export default function AdminTabsLayout() {
  const { user, can } = useSession();

  if (user?.role === 'DOCTOR') return <Redirect href="/doctor/home" />;

  const hiddenRoutes = [
    !can('appointments') && 'appointments',
    !can('messages') && 'inbox',
    !can('patients') && 'patients',
  ].filter(Boolean) as string[];

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} icons={ICONS} hiddenRoutes={hiddenRoutes} />}
      backBehavior="history"
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" options={{ title: 'TAB_HOME' }} />
      <Tabs.Screen name="appointments" options={{ title: 'TAB_APPOINTMENTS' }} />
      <Tabs.Screen name="inbox" options={{ title: 'TAB_INBOX' }} />
      <Tabs.Screen name="patients" options={{ title: 'TAB_PATIENTS' }} />
      <Tabs.Screen name="more" options={{ title: 'TAB_MORE' }} />
    </Tabs>
  );
}
