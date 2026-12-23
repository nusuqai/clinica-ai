import api from '@/apis';
import { MyProfile, UpdateMyProfileBody } from '@/apis/@types/account';

export const accountApi = api.injectEndpoints({
  endpoints: (build) => ({
    getMyProfile: build.query<MyProfile, void>({
      query: () => ({
        url: '/me/profile',
        method: 'GET',
      }),
      providesTags: ['User'],
    }),

    updateMyProfile: build.mutation<MyProfile, UpdateMyProfileBody>({
      query: (body) => ({
        url: '/me/profile',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['User'],
    }),
  }),
});

export const { useGetMyProfileQuery, useUpdateMyProfileMutation } = accountApi;
