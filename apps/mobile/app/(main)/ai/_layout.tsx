import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function AiLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'NAV_AI_SETTINGS' })} />
      <Stack.Screen name="usage" options={createScreenOptions({ title: 'USAGE_REPORT' })} />
    </Stack>
  );
}
