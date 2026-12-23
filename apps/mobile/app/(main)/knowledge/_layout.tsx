import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function KnowledgeLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'NAV_KNOWLEDGE' })} />
      <Stack.Screen name="[id]/index" options={createScreenOptions({ title: 'KB_DOCUMENT' })} />
    </Stack>
  );
}
