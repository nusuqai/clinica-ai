import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function ReportsLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'NAV_REPORTS' })} />
      <Stack.Screen
        name="export"
        options={createScreenOptions({ title: 'REPORTS_EXPORT_SCREEN' })}
      />
    </Stack>
  );
}
