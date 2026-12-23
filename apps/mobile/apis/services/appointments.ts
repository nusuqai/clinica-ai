import api from '@/apis';
import {
  AppointmentDetail,
  AppointmentListItem,
  AppointmentStatusCounts,
  AvailabilityDaysParams,
  AvailabilityParams,
  AvailableDay,
  CompleteVisitBody,
  CompleteVisitResponse,
  CompletionDraft,
  CreateAppointmentBody,
  DayAvailability,
  GetAppointmentCountsParams,
  GetAppointmentsParams,
  MoveAppointmentBody,
  RenameAttachmentBody,
  UpdateAppointmentStatusBody,
} from '@/apis/@types/appointments';
import { Attachment, ID, TimeString, UploadFile } from '@/apis/@types/common';
import { PaginatedResponse } from '@/apis/@types/general';
import { PAGE_INFINITE_OPTIONS } from '@/apis/pagination';

const LIST_TAG = { type: 'Appointment', id: 'LIST' } as const;

/** Invalidated after any change to one appointment: itself, the lists and the home numbers. */
const appointmentChanged = (id: ID) => [
  { type: 'Appointment' as const, id },
  LIST_TAG,
  'Dashboard' as const,
];

/** Serialises array params as a comma list (`serviceIds=a,b`). */
const joinIds = (ids?: ID[]) => (ids?.length ? ids.join(',') : undefined);

/**
 * Appointments. The backend scopes every list by role and branch: a doctor
 * only receives their own appointments.
 */
export const appointmentsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getAppointments: build.infiniteQuery<
      PaginatedResponse<AppointmentListItem>,
      GetAppointmentsParams,
      number
    >({
      infiniteQueryOptions: PAGE_INFINITE_OPTIONS,
      query: ({ queryArg, pageParam }) => ({
        url: '/appointments',
        method: 'GET',
        params: { ...queryArg, page: pageParam },
      }),
      providesTags: [LIST_TAG],
    }),

    getAppointmentCounts: build.query<AppointmentStatusCounts, GetAppointmentCountsParams>({
      query: (params) => ({ url: '/appointments/counts', method: 'GET', params }),
      providesTags: [LIST_TAG],
    }),

    /** The patient's latest appointments (patient file). */
    getPatientAppointments: build.query<AppointmentListItem[], { patientId: ID; limit?: number }>({
      query: ({ patientId, limit }) => ({
        url: `/patients/${patientId}/appointments`,
        method: 'GET',
        params: { limit },
      }),
      providesTags: [LIST_TAG],
    }),

    getAppointment: build.query<AppointmentDetail, ID>({
      query: (id) => ({ url: `/appointments/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [
        { type: 'Appointment', id },
        { type: 'Attachment', id },
      ],
    }),

    updateAppointmentStatus: build.mutation<
      AppointmentDetail,
      { id: ID; body: UpdateAppointmentStatusBody }
    >({
      query: ({ id, body }) => ({ url: `/appointments/${id}/status`, method: 'PATCH', body }),
      invalidatesTags: (_result, _error, { id }) => appointmentChanged(id),
    }),

    updateDoctorNotes: build.mutation<AppointmentDetail, { id: ID; doctorNotes: string | null }>({
      query: ({ id, doctorNotes }) => ({
        url: `/appointments/${id}/doctor-notes`,
        method: 'PATCH',
        body: { doctorNotes },
      }),
      invalidatesTags: (_result, _error, { id }) => appointmentChanged(id),
    }),

    /** DAY_ONLY: set, update or clear (null) the visit time. */
    updateScheduledTime: build.mutation<
      AppointmentDetail,
      { id: ID; scheduledTime: TimeString | null }
    >({
      query: ({ id, scheduledTime }) => ({
        url: `/appointments/${id}/scheduled-time`,
        method: 'PATCH',
        body: { scheduledTime },
      }),
      invalidatesTags: (_result, _error, { id }) => appointmentChanged(id),
    }),

    /** DAY_ONLY: move the visit to another day. */
    moveAppointment: build.mutation<AppointmentDetail, { id: ID; body: MoveAppointmentBody }>({
      query: ({ id, body }) => ({ url: `/appointments/${id}/move`, method: 'POST', body }),
      invalidatesTags: (_result, _error, { id }) => [...appointmentChanged(id), 'AppointmentSlot'],
    }),

    /** AFTER_SERVICE line: record the price once it is known. */
    updateItemPrice: build.mutation<AppointmentDetail, { id: ID; itemId: ID; unitPrice: number }>({
      query: ({ id, itemId, unitPrice }) => ({
        url: `/appointments/${id}/items/${itemId}/price`,
        method: 'PATCH',
        body: { unitPrice },
      }),
      invalidatesTags: (_result, _error, { id }) => appointmentChanged(id),
    }),

    uploadAppointmentAttachment: build.mutation<Attachment, { id: ID; file: UploadFile }>({
      query: ({ id, file }) => {
        const body = new FormData();
        // React Native's FormData accepts { uri, name, type } file parts.
        body.append('file', file as unknown as Blob);
        return { url: `/appointments/${id}/attachments`, method: 'POST', body };
      },
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Attachment', id }],
    }),

    renameAppointmentAttachment: build.mutation<
      Attachment,
      { id: ID; attachmentId: ID; body: RenameAttachmentBody }
    >({
      query: ({ id, attachmentId, body }) => ({
        url: `/appointments/${id}/attachments/${attachmentId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Attachment', id }],
    }),

    deleteAppointmentAttachment: build.mutation<void, { id: ID; attachmentId: ID }>({
      query: ({ id, attachmentId }) => ({
        url: `/appointments/${id}/attachments/${attachmentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Attachment', id }],
    }),

    /* Booking */

    getAvailableDays: build.query<AvailableDay[], AvailabilityDaysParams>({
      query: ({ serviceIds, ...params }) => ({
        url: '/appointments/availability/days',
        method: 'GET',
        params: { ...params, serviceIds: joinIds(serviceIds) },
      }),
      providesTags: ['AppointmentSlot'],
    }),

    getDayAvailability: build.query<DayAvailability, AvailabilityParams>({
      query: ({ serviceIds, ...params }) => ({
        url: '/appointments/availability',
        method: 'GET',
        params: { ...params, serviceIds: joinIds(serviceIds) },
      }),
      providesTags: ['AppointmentSlot'],
    }),

    createAppointment: build.mutation<AppointmentDetail, CreateAppointmentBody>({
      query: (body) => ({ url: '/appointments', method: 'POST', body }),
      invalidatesTags: [LIST_TAG, 'AppointmentSlot', 'Dashboard', { type: 'Patient', id: 'LIST' }],
    }),

    /* Complete visit */

    getCompletionDraft: build.query<CompletionDraft, ID>({
      query: (id) => ({ url: `/appointments/${id}/completion`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'Appointment', id }],
    }),

    completeVisit: build.mutation<CompleteVisitResponse, { id: ID; body: CompleteVisitBody }>({
      query: ({ id, body }) => ({ url: `/appointments/${id}/complete`, method: 'POST', body }),
      invalidatesTags: (_result, _error, { id }) => [
        ...appointmentChanged(id),
        'PatientPackage',
        'TreatmentRecord',
      ],
    }),
  }),
});

export const {
  useGetAppointmentsInfiniteQuery,
  useGetAppointmentCountsQuery,
  useGetPatientAppointmentsQuery,
  useGetAppointmentQuery,
  useUpdateAppointmentStatusMutation,
  useUpdateDoctorNotesMutation,
  useUpdateScheduledTimeMutation,
  useMoveAppointmentMutation,
  useUpdateItemPriceMutation,
  useUploadAppointmentAttachmentMutation,
  useRenameAppointmentAttachmentMutation,
  useDeleteAppointmentAttachmentMutation,
  useGetAvailableDaysQuery,
  useGetDayAvailabilityQuery,
  useCreateAppointmentMutation,
  useGetCompletionDraftQuery,
  useCompleteVisitMutation,
} = appointmentsApi;
