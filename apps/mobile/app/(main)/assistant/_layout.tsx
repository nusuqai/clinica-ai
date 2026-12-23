import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function AssistantLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'ASSISTANT_TITLE' })} />
      <Stack.Screen
        name="events/[event]"
        options={createScreenOptions({ title: 'ASSISTANT_RECIPIENTS' })}
      />
    </Stack>
  );
}
