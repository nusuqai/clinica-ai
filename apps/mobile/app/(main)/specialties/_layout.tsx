import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function SpecialtiesLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'SPECIALTIES_TITLE' })} />
    </Stack>
  );
}
