import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function TeamLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'TEAM_TITLE' })} />
      <Stack.Screen name="invite" options={createScreenOptions({ title: 'TEAM_ADD_MEMBER' })} />
      <Stack.Screen
        name="members/[id]"
        options={createScreenOptions({ title: 'TEAM_MEMBER_ACCESS' })}
      />
      <Stack.Screen name="roles/new" options={createScreenOptions({ title: 'TEAM_NEW_ROLE' })} />
      <Stack.Screen name="roles/[id]" options={createScreenOptions({ title: 'TEAM_EDIT_ROLE' })} />
    </Stack>
  );
}
