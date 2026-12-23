import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function MedicalLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="records/new" options={createScreenOptions({ title: 'MED_NEW_RECORD' })} />
      <Stack.Screen
        name="records/[id]/edit"
        options={createScreenOptions({ title: 'MED_EDIT_RECORD' })}
      />
      <Stack.Screen
        name="health-profile/[patientId]"
        options={createScreenOptions({ title: 'MED_EDIT_HEALTH_PROFILE' })}
      />
    </Stack>
  );
}
