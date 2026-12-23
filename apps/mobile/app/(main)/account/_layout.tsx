import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function AccountLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'MY_ACCOUNT' })} />
      <Stack.Screen name="edit" options={createScreenOptions({ title: 'EDIT_PROFILE' })} />
    </Stack>
  );
}
