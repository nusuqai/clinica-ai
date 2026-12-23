import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function DoctorsLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'DOCTORS_TITLE' })} />
      <Stack.Screen name="new" options={createScreenOptions({ title: 'DOCTORS_ADD' })} />
      <Stack.Screen name="[id]/index" options={createScreenOptions({ title: 'DOCTORS_PROFILE' })} />
      <Stack.Screen name="[id]/edit" options={createScreenOptions({ title: 'DOCTORS_EDIT' })} />
      <Stack.Screen
        name="[id]/rules/new"
        options={createScreenOptions({ title: 'SCHEDULE_ADD_RULE' })}
      />
      <Stack.Screen
        name="[id]/rules/[ruleId]"
        options={createScreenOptions({ title: 'SCHEDULE_EDIT_RULE' })}
      />
    </Stack>
  );
}
