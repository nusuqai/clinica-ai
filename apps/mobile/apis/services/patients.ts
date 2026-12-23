import api from '@/apis';
import { ID } from '@/apis/@types/common';
import { PaginatedResponse } from '@/apis/@types/general';
import {
  CreatePatientBody,
  CreatePatientResponse,
  GetPatientsParams,
  PatientDetail,
  PatientListItem,
  PatientOption,
  UpdatePatientBody,
} from '@/apis/@types/patients';
import { PAGE_INFINITE_OPTIONS } from '@/apis/pagination';

/**
 * Patients. The backend scopes the list by role: admins/staff see the clinic's
 * patients, a doctor sees only patients they have treated.
 */
export const patientsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getPatients: build.infiniteQuery<PaginatedResponse<PatientListItem>, GetPatientsParams, number>(
      {
        infiniteQueryOptions: PAGE_INFINITE_OPTIONS,
        query: ({ queryArg, pageParam }) => ({
          url: '/patients',
          method: 'GET',
          params: { ...queryArg, page: pageParam },
        }),
        providesTags: [{ type: 'Patient', id: 'LIST' }],
      }
    ),

    searchPatients: build.query<PatientOption[], string>({
      query: (search) => ({
        url: '/patients/search',
        method: 'GET',
        params: { search },
      }),
      providesTags: [{ type: 'Patient', id: 'LIST' }],
    }),

    getPatient: build.query<PatientDetail, ID>({
      query: (id) => ({
        url: `/patients/${id}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, id) => [{ type: 'Patient', id }],
    }),

    createPatient: build.mutation<CreatePatientResponse, CreatePatientBody>({
      query: (body) => ({
        url: '/patients',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Patient', id: 'LIST' }],
    }),

    updatePatient: build.mutation<PatientDetail, { id: ID; body: UpdatePatientBody }>({
      query: ({ id, body }) => ({
        url: `/patients/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Patient', id },
        { type: 'Patient', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetPatientsInfiniteQuery,
  useSearchPatientsQuery,
  useGetPatientQuery,
  useCreatePatientMutation,
  useUpdatePatientMutation,
} = patientsApi;
