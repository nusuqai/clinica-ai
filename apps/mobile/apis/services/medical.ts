import api from '@/apis';
import { ID } from '@/apis/@types/common';
import {
  CreateTreatmentRecordBody,
  PatientHealthProfile,
  PatientTreatmentTimeline,
  SaveHealthProfileBody,
  TreatmentRecord,
  TreatmentRecordBody,
} from '@/apis/@types/medical';

/** Medical records: treatment records (one per visit) and the patient's health profile. */
export const medicalApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Records newest first, plus completed visits still missing a record. */
    getPatientTreatmentRecords: build.query<PatientTreatmentTimeline, ID>({
      query: (patientId) => ({
        url: `/patients/${patientId}/treatment-records`,
        method: 'GET',
      }),
      providesTags: (_result, _error, patientId) => [
        { type: 'TreatmentRecord', id: `PATIENT_${patientId}` },
      ],
    }),

    getTreatmentRecord: build.query<TreatmentRecord, ID>({
      query: (id) => ({ url: `/treatment-records/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'TreatmentRecord', id }],
    }),

    /** The record written for one visit, or null when there is none yet. */
    getAppointmentTreatmentRecord: build.query<TreatmentRecord | null, ID>({
      query: (appointmentId) => ({
        url: `/appointments/${appointmentId}/treatment-record`,
        method: 'GET',
      }),
      providesTags: (_result, _error, appointmentId) => [
        { type: 'TreatmentRecord', id: `APPOINTMENT_${appointmentId}` },
      ],
    }),

    createTreatmentRecord: build.mutation<TreatmentRecord, CreateTreatmentRecordBody>({
      query: (body) => ({ url: '/treatment-records', method: 'POST', body }),
      invalidatesTags: (_result, _error, body) => [
        { type: 'TreatmentRecord', id: `PATIENT_${body.patientId}` },
        ...(body.appointmentId
          ? [{ type: 'TreatmentRecord' as const, id: `APPOINTMENT_${body.appointmentId}` }]
          : []),
        { type: 'Patient', id: body.patientId },
      ],
    }),

    updateTreatmentRecord: build.mutation<TreatmentRecord, { id: ID; body: TreatmentRecordBody }>({
      query: ({ id, body }) => ({ url: `/treatment-records/${id}`, method: 'PATCH', body }),
      invalidatesTags: (result, _error, { id }) => [
        { type: 'TreatmentRecord', id },
        ...(result
          ? [
              { type: 'TreatmentRecord' as const, id: `PATIENT_${result.patientId}` },
              ...(result.appointmentId
                ? [{ type: 'TreatmentRecord' as const, id: `APPOINTMENT_${result.appointmentId}` }]
                : []),
            ]
          : []),
      ],
    }),

    getHealthProfile: build.query<PatientHealthProfile, ID>({
      query: (patientId) => ({ url: `/patients/${patientId}/health-profile`, method: 'GET' }),
      providesTags: (_result, _error, patientId) => [{ type: 'HealthProfile', id: patientId }],
    }),

    saveHealthProfile: build.mutation<
      PatientHealthProfile,
      { patientId: ID; body: SaveHealthProfileBody }
    >({
      query: ({ patientId, body }) => ({
        url: `/patients/${patientId}/health-profile`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { patientId }) => [
        { type: 'HealthProfile', id: patientId },
      ],
    }),
  }),
});

export const {
  useGetPatientTreatmentRecordsQuery,
  useGetTreatmentRecordQuery,
  useGetAppointmentTreatmentRecordQuery,
  useCreateTreatmentRecordMutation,
  useUpdateTreatmentRecordMutation,
  useGetHealthProfileQuery,
  useSaveHealthProfileMutation,
} = medicalApi;
