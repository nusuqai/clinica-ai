import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function OperationsLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'NAV_OPERATIONS' })} />
      <Stack.Screen name="new" options={createScreenOptions({ title: 'OPS_NEW' })} />
      <Stack.Screen
        name="[id]/index"
        options={createScreenOptions({ title: 'OPS_DETAIL_TITLE' })}
      />
      <Stack.Screen name="[id]/edit" options={createScreenOptions({ title: 'OPS_EDIT_DATA' })} />
      <Stack.Screen
        name="[id]/schedule"
        options={createScreenOptions({ title: 'OPS_SCHEDULE_TITLE' })}
      />
      <Stack.Screen
        name="[id]/send"
        options={createScreenOptions({ title: 'OPS_SEND_TO_PATIENT' })}
      />
      <Stack.Screen
        name="[id]/payment"
        options={createScreenOptions({ title: 'OPS_ADD_PAYMENT' })}
      />
      <Stack.Screen
        name="[id]/instructions"
        options={createScreenOptions({ title: 'OPS_INSTRUCTIONS_TITLE' })}
      />
    </Stack>
  );
}
