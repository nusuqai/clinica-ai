import AsyncStorage from '@react-native-async-storage/async-storage';
import store from '@/redux';
import { login, setUserInfo } from '@/redux/authReducer';
import { User } from '@/apis/services/auth/types';
import { clearSecureStorage, getSecureItem } from '@/utils/secureStorage';

/**
 * Restores the session saved by `loginHandler`, returning the user or null.
 *
 * `remember_me` lives in AsyncStorage, which an uninstall wipes. Keychain data
 * survives an uninstall on iOS, so without the flag any token left in
 * SecureStore is from a previous install: clear it instead of signing in.
 */
export default async function restoreSession(): Promise<User | null> {
  const rememberMe = await AsyncStorage.getItem('remember_me');
  if (!rememberMe) {
    await clearSecureStorage();
    return null;
  }

  const [token, userInfo] = await Promise.all([getSecureItem('token'), getSecureItem('userInfo')]);
  if (!token || !userInfo) return null;

  try {
    const user = JSON.parse(userInfo) as User;
    store.dispatch(setUserInfo(user));
    store.dispatch(login(token));
    return user;
  } catch {
    await clearSecureStorage();
    return null;
  }
}
