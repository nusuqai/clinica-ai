import {
  createApi,
  fetchBaseQuery,
  retry,
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DomainUrl from '@/apis/Domain';
import { login, logout } from '@/redux/authReducer';
import { RootState } from '@/redux';
import { getSecureItem, setSecureItem, clearSecureStorage } from '@/utils/secureStorage';
import tagTypes from './tagTypes';
import { AuthTokenResponse } from './services/auth/types';
import mockBaseQuery from './mocks/mockBaseQuery';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: `${DomainUrl}/api`,
  prepareHeaders: async (headers, { getState }) => {
    const { token } = (getState() as RootState).auth;
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    const lang = await AsyncStorage.getItem('lang');
    headers.set('Accept-Language', lang === 'en' ? 'en' : 'ar');
    return headers;
  },
});

const baseQueryWithRetry = retry(rawBaseQuery, { maxRetries: 0 });

/** One refresh at a time: parallel 401s wait for the same refresh request. */
let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = async (
  api: Parameters<BaseQueryFn>[1],
  extraOptions: object
): Promise<string | null> => {
  const refreshToken = await getSecureItem('refreshToken');
  if (!refreshToken) return null;

  const result = await rawBaseQuery(
    { url: '/auth/refresh', method: 'POST', body: { refreshToken } },
    api,
    extraOptions
  );
  const data = result.data as AuthTokenResponse | undefined;
  if (!data?.accessToken) return null;

  await setSecureItem('token', data.accessToken);
  if (data.refreshToken) await setSecureItem('refreshToken', data.refreshToken);
  api.dispatch(login(data.accessToken));
  return data.accessToken;
};

/**
 * Base query with token refresh: on a 401 it refreshes the access token once
 * and retries the request; if the refresh fails the user is logged out.
 */
export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await baseQueryWithRetry(args, api, extraOptions);

  const isAuthRequest = typeof args !== 'string' && args.url.startsWith('/auth/');
  if (result.error?.status === 401 && !isAuthRequest) {
    refreshPromise = refreshPromise || refreshAccessToken(api, extraOptions);
    const newToken = await refreshPromise.finally(() => {
      refreshPromise = null;
    });

    if (newToken) {
      result = await baseQueryWithRetry(args, api, extraOptions);
    } else {
      await clearSecureStorage();
      api.dispatch(logout());
    }
  }

  return result;
};

/**
 * Base API. Feature endpoints are injected from `apis/services/<feature>/index.ts`
 * with `api.injectEndpoints`, so every feature shares one cache and one set
 * of tags (see `tagTypes.ts`).
 */
const api = createApi({
  reducerPath: 'splitApi',
  // Real API — commented out while the UI runs on dummy data.
  // To integrate: restore the line below, then delete `apis/mocks/` and the mockBaseQuery import.
  // baseQuery: baseQueryWithReauth,
  baseQuery: mockBaseQuery,
  tagTypes,
  endpoints: () => ({}),
});

export default api;
