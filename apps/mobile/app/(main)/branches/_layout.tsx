import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function BranchesLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'NAV_BRANCHES' })} />
      <Stack.Screen name="new" options={createScreenOptions({ title: 'BRANCH_ADD' })} />
      <Stack.Screen name="[id]/index" options={createScreenOptions({ title: 'BRANCH_EDIT' })} />
    </Stack>
  );
}
