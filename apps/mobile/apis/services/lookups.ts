import api from '@/apis';
import {
  BranchOption,
  CategoryOption,
  DoctorOption,
  PackageOption,
  ServiceOption,
  ServiceOptionsParams,
  SpecialtyOption,
  TeamMemberOption,
} from '@/apis/@types/lookups';

/**
 * Shared option lists for pickers and filters, used across features.
 * Scoped by the member's branches on the backend.
 */
export const lookupsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getBranchOptions: build.query<BranchOption[], void>({
      query: () => ({ url: '/lookups/branches', method: 'GET' }),
      providesTags: ['Branch'],
    }),

    getDoctorOptions: build.query<DoctorOption[], { activeOnly?: boolean } | void>({
      query: (params) => ({ url: '/lookups/doctors', method: 'GET', params: params ?? undefined }),
      providesTags: ['Doctor'],
    }),

    getServiceOptions: build.query<ServiceOption[], ServiceOptionsParams | void>({
      query: (params) => ({ url: '/lookups/services', method: 'GET', params: params ?? undefined }),
      providesTags: ['Service'],
    }),

    getSpecialtyOptions: build.query<SpecialtyOption[], void>({
      query: () => ({ url: '/lookups/specialties', method: 'GET' }),
      providesTags: ['Specialty'],
    }),

    getCategoryOptions: build.query<CategoryOption[], void>({
      query: () => ({ url: '/lookups/categories', method: 'GET' }),
      providesTags: ['Category'],
    }),

    getPackageOptions: build.query<PackageOption[], { branchId?: string } | void>({
      query: (params) => ({ url: '/lookups/packages', method: 'GET', params: params ?? undefined }),
      providesTags: ['Package'],
    }),

    getTeamMemberOptions: build.query<TeamMemberOption[], void>({
      query: () => ({ url: '/lookups/team-members', method: 'GET' }),
      providesTags: ['TeamMember'],
    }),
  }),
});

export const {
  useGetBranchOptionsQuery,
  useGetDoctorOptionsQuery,
  useGetServiceOptionsQuery,
  useGetSpecialtyOptionsQuery,
  useGetCategoryOptionsQuery,
  useGetPackageOptionsQuery,
  useGetTeamMemberOptionsQuery,
} = lookupsApi;
