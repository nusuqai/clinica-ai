import api from '@/apis';
import { ID } from '@/apis/@types/common';
import { Specialty, SpecialtyBody } from '@/apis/@types/specialties';

/**
 * Clinic specialties. Writes invalidate the `Specialty` tag, which also
 * refreshes the specialty options used by the doctor form and filters.
 */
export const specialtiesApi = api.injectEndpoints({
  endpoints: (build) => ({
    getSpecialties: build.query<Specialty[], void>({
      query: () => ({ url: '/specialties', method: 'GET' }),
      providesTags: ['Specialty'],
    }),

    createSpecialty: build.mutation<Specialty, SpecialtyBody>({
      query: (body) => ({ url: '/specialties', method: 'POST', body }),
      invalidatesTags: ['Specialty'],
    }),

    updateSpecialty: build.mutation<Specialty, { id: ID; body: SpecialtyBody }>({
      query: ({ id, body }) => ({ url: `/specialties/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Specialty', 'Doctor'],
    }),

    deleteSpecialty: build.mutation<void, ID>({
      query: (id) => ({ url: `/specialties/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Specialty', 'Doctor'],
    }),
  }),
});

export const {
  useGetSpecialtiesQuery,
  useCreateSpecialtyMutation,
  useUpdateSpecialtyMutation,
  useDeleteSpecialtyMutation,
} = specialtiesApi;
