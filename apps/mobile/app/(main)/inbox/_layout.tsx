import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function InboxLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      {/* The thread draws its own chat header. */}
      <Stack.Screen name="[id]" options={{ headerShown: false, animation: 'slide_from_right' }} />
      <Stack.Screen name="labels" options={createScreenOptions({ title: 'INBOX_LABELS' })} />
      <Stack.Screen
        name="quick-replies/index"
        options={createScreenOptions({ title: 'INBOX_QUICK_REPLIES' })}
      />
      <Stack.Screen
        name="quick-replies/new"
        options={createScreenOptions({ title: 'INBOX_ADD_QUICK_REPLY' })}
      />
      <Stack.Screen
        name="quick-replies/[id]"
        options={createScreenOptions({ title: 'INBOX_EDIT_QUICK_REPLY' })}
      />
    </Stack>
  );
}
