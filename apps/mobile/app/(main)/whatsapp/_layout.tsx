import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function WhatsappLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen
        name="automation"
        options={createScreenOptions({ title: 'WA_AUTOMATION_TITLE' })}
      />
      <Stack.Screen
        name="configuration"
        options={createScreenOptions({ title: 'NAV_WHATSAPP_CONFIGURATION' })}
      />
      <Stack.Screen name="link" options={createScreenOptions({ title: 'WA_LINK_NUMBER' })} />
    </Stack>
  );
}
