import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearSecureStorage } from '@/utils/secureStorage';
import { THEME_STORAGE_KEY } from '@/utils/switchTheme';

/** Device preferences that outlive a session. */
const KEPT_KEYS = [THEME_STORAGE_KEY, 'lang'];

/** Clears the session: secure tokens plus AsyncStorage, keeping device preferences. */
export default async function clearStorage() {
  await clearSecureStorage();
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((key) => !KEPT_KEYS.includes(key)));
}
