import api from '@/apis';
import { AdminDashboard, DoctorDashboard } from '@/apis/@types/dashboard';

/** Home screen summaries. Counts are scoped by the member's branches on the backend. */
export const dashboardApi = api.injectEndpoints({
  endpoints: (build) => ({
    getAdminDashboard: build.query<AdminDashboard, void>({
      query: () => ({
        url: '/dashboard/admin',
        method: 'GET',
      }),
      providesTags: ['Dashboard'],
    }),

    getDoctorDashboard: build.query<DoctorDashboard, void>({
      query: () => ({
        url: '/dashboard/doctor',
        method: 'GET',
      }),
      providesTags: ['Dashboard'],
    }),
  }),
});

export const { useGetAdminDashboardQuery, useGetDoctorDashboardQuery } = dashboardApi;
