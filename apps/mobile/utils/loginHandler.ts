import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '@/apis';
import store from '@/redux';
import { login, setUserInfo } from '@/redux/authReducer';
import { User } from '@/apis/services/auth/types';
import { setSecureItem } from '@/utils/secureStorage';

/**
 * Starts a session. Staff stay signed in on their device, so tokens and the
 * profile always go to encrypted SecureStore; `remember_me` marks the session
 * as one this install created (see `restoreSession`).
 */
export default async function loginHandler({
  token,
  refreshToken,
  userInfo,
}: {
  token: string;
  refreshToken?: string;
  userInfo: User;
}) {
  await Promise.all([
    setSecureItem('token', token),
    refreshToken ? setSecureItem('refreshToken', refreshToken) : Promise.resolve(),
    setSecureItem('userInfo', JSON.stringify(userInfo)),
    AsyncStorage.setItem('remember_me', 'true'),
  ]);
  store.dispatch(api.util.resetApiState());
  store.dispatch(login(token));
  store.dispatch(setUserInfo(userInfo));
}
