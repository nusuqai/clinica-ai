import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function AppointmentsLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="new" options={createScreenOptions({ title: 'APPT_BOOK_TITLE' })} />
      <Stack.Screen
        name="[id]/index"
        options={createScreenOptions({ title: 'APPT_DETAIL_TITLE' })}
      />
      <Stack.Screen
        name="[id]/complete"
        options={createScreenOptions({ title: 'APPT_COMPLETE_VISIT' })}
      />
    </Stack>
  );
}
