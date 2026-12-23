import api from '@/apis';
import { ClinicInfo, UpdateClinicInfoBody } from './types';

/** The clinic's own profile (needs the `clinic` permission). */
export const clinicApi = api.injectEndpoints({
  endpoints: (build) => ({
    getClinicInfo: build.query<ClinicInfo, void>({
      query: () => ({ url: '/clinic', method: 'GET' }),
      providesTags: ['Clinic'],
    }),

    updateClinicInfo: build.mutation<ClinicInfo, UpdateClinicInfoBody>({
      query: (body) => ({ url: '/clinic', method: 'PUT', body }),
      invalidatesTags: ['Clinic'],
    }),
  }),
});

export const { useGetClinicInfoQuery, useUpdateClinicInfoMutation } = clinicApi;
