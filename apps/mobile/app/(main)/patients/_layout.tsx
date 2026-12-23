import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function PatientsLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="new" options={createScreenOptions({ title: 'ADD_PATIENT' })} />
      <Stack.Screen name="[id]/index" options={createScreenOptions({ title: 'PATIENT_FILE' })} />
      <Stack.Screen name="[id]/edit" options={createScreenOptions({ title: 'EDIT_PATIENT' })} />
    </Stack>
  );
}
