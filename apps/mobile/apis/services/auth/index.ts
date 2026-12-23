import api from '@/apis';
import { SuccessResponse } from '@/apis/@types/general';
import { ForgotPasswordBody, LoginBody, LoginResponse, User } from './types';

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    getUserInfo: build.query<User, void>({
      query: () => ({
        url: '/auth/me',
        method: 'GET',
      }),
      providesTags: ['User'],
    }),

    login: build.mutation<LoginResponse, LoginBody>({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['User'],
    }),

    forgotPassword: build.mutation<SuccessResponse, ForgotPasswordBody>({
      query: (body) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body,
      }),
    }),

    logout: build.mutation<SuccessResponse, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
    }),
  }),
});

export const {
  useGetUserInfoQuery,
  useLoginMutation,
  useForgotPasswordMutation,
  useLogoutMutation,
} = authApi;
