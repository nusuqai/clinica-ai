import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function PatientPackagesLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="sell" options={createScreenOptions({ title: 'PP_SELL_TITLE' })} />
      <Stack.Screen name="[id]/index" options={createScreenOptions({ title: 'PP_DETAIL_TITLE' })} />
    </Stack>
  );
}
