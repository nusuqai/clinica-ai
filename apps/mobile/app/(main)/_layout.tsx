import { Redirect, Stack } from 'expo-router';
import useSession from '@/hooks/useSession';

/**
 * Signed-in area. Each feature folder (appointments/, patients/, ...) has its
 * own Stack layout with titled headers; the role tab shells live in admin/ and doctor/.
 */
export default function MainLayout() {
  const { user } = useSession();

  if (!user) return <Redirect href="/(auth)/login" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
