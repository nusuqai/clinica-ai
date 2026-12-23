import api from '@/apis';
import store from '@/redux';
import { logout } from '@/redux/authReducer';
import clearStorage from '@/utils/clearStorage';

/** Ends the session: clears stored tokens and every cached API response. */
export default async function logoutHandler() {
  await clearStorage();
  store.dispatch(logout());
  store.dispatch(api.util.resetApiState());
}
