import api from '@/apis';
import { ID } from '@/apis/@types/common';
import {
  AdvanceQueueArgs,
  AvailabilityRule,
  AvailabilityRuleBody,
  DoctorAppointment,
  DoctorBody,
  DoctorDayQueue,
  DoctorDetail,
  DoctorListItem,
  DoctorService,
  GenerateSlotsBody,
  GenerateSlotsResponse,
  GetDoctorAppointmentsParams,
  GetDoctorsParams,
  GetScheduleDaysParams,
  QueueBookingArgs,
  QueueDayArgs,
  ScheduleDayDetail,
  ScheduleDaySummary,
  SetBookingTimeBody,
  UpdateDoctorServicesBody,
  UpdateQueueSettingsArgs,
} from '@/apis/@types/doctors';
import { PaginatedResponse } from '@/apis/@types/general';
import { PAGE_INFINITE_OPTIONS } from '@/apis/pagination';

/** Tags refreshed whenever a doctor's availability changes. */
const SCHEDULE_TAGS = ['AvailabilityRule', 'Slot', 'Queue'] as const;

/**
 * Doctors, their services, availability rules, generated slots and the
 * daily queue. A doctor uses the same endpoints with their own `doctorId`.
 */
export const doctorsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /* ---------------------------- doctors ---------------------------- */
    getDoctors: build.infiniteQuery<PaginatedResponse<DoctorListItem>, GetDoctorsParams, number>({
      infiniteQueryOptions: PAGE_INFINITE_OPTIONS,
      query: ({ queryArg, pageParam }) => ({
        url: '/doctors',
        method: 'GET',
        params: { ...queryArg, page: pageParam },
      }),
      providesTags: ['Doctor'],
    }),

    getDoctor: build.query<DoctorDetail, ID>({
      query: (id) => ({ url: `/doctors/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'Doctor', id }],
    }),

    createDoctor: build.mutation<DoctorDetail, DoctorBody>({
      query: (body) => ({ url: '/doctors', method: 'POST', body }),
      invalidatesTags: ['Doctor', 'Specialty'],
    }),

    updateDoctor: build.mutation<DoctorDetail, { id: ID; body: DoctorBody }>({
      query: ({ id, body }) => ({ url: `/doctors/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Doctor', 'Specialty'],
    }),

    setDoctorActive: build.mutation<DoctorDetail, { id: ID; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/doctors/${id}/status`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: ['Doctor'],
    }),

    deleteDoctor: build.mutation<void, ID>({
      query: (id) => ({ url: `/doctors/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Doctor', 'Specialty'],
    }),

    /* -------------------------- appointments ------------------------- */
    getDoctorAppointments: build.infiniteQuery<
      PaginatedResponse<DoctorAppointment>,
      GetDoctorAppointmentsParams,
      number
    >({
      infiniteQueryOptions: PAGE_INFINITE_OPTIONS,
      query: ({ queryArg: { doctorId, ...params }, pageParam }) => ({
        url: `/doctors/${doctorId}/appointments`,
        method: 'GET',
        params: { ...params, page: pageParam },
      }),
      providesTags: ['Appointment'],
    }),

    /* ---------------------------- services --------------------------- */
    getDoctorServices: build.query<DoctorService[], ID>({
      query: (doctorId) => ({ url: `/doctors/${doctorId}/services`, method: 'GET' }),
      providesTags: (_result, _error, doctorId) => [{ type: 'DoctorService', id: doctorId }],
    }),

    updateDoctorServices: build.mutation<
      DoctorService[],
      { doctorId: ID; body: UpdateDoctorServicesBody }
    >({
      query: ({ doctorId, body }) => ({
        url: `/doctors/${doctorId}/services`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { doctorId }) => [
        { type: 'DoctorService', id: doctorId },
        'Service',
      ],
    }),

    /* ----------------------- availability rules ---------------------- */
    getAvailabilityRules: build.query<AvailabilityRule[], ID>({
      query: (doctorId) => ({ url: `/doctors/${doctorId}/availability-rules`, method: 'GET' }),
      providesTags: ['AvailabilityRule'],
    }),

    createAvailabilityRule: build.mutation<
      AvailabilityRule,
      { doctorId: ID; body: AvailabilityRuleBody }
    >({
      query: ({ doctorId, body }) => ({
        url: `/doctors/${doctorId}/availability-rules`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [...SCHEDULE_TAGS],
    }),

    updateAvailabilityRule: build.mutation<
      AvailabilityRule,
      { id: ID; body: Partial<AvailabilityRuleBody> & { isActive?: boolean } }
    >({
      query: ({ id, body }) => ({ url: `/availability-rules/${id}`, method: 'PATCH', body }),
      invalidatesTags: [...SCHEDULE_TAGS],
    }),

    deleteAvailabilityRule: build.mutation<void, ID>({
      query: (id) => ({ url: `/availability-rules/${id}`, method: 'DELETE' }),
      invalidatesTags: [...SCHEDULE_TAGS],
    }),

    generateRuleSlots: build.mutation<GenerateSlotsResponse, { id: ID; body: GenerateSlotsBody }>({
      query: ({ id, body }) => ({
        url: `/availability-rules/${id}/generate`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [...SCHEDULE_TAGS],
    }),

    /* ---------------------------- schedule --------------------------- */
    getScheduleDays: build.query<ScheduleDaySummary[], GetScheduleDaysParams>({
      query: ({ doctorId, from, to }) => ({
        url: `/doctors/${doctorId}/schedule/days`,
        method: 'GET',
        params: { from, to },
      }),
      providesTags: ['Slot'],
    }),

    getScheduleDay: build.query<ScheduleDayDetail, QueueDayArgs>({
      query: ({ doctorId, date }) => ({
        url: `/doctors/${doctorId}/schedule/days/${date}`,
        method: 'GET',
      }),
      providesTags: ['Slot', 'Appointment'],
    }),

    setSlotBlocked: build.mutation<void, { slotId: ID; isBlocked: boolean }>({
      query: ({ slotId, isBlocked }) => ({
        url: `/slots/${slotId}`,
        method: 'PATCH',
        body: { isBlocked },
      }),
      invalidatesTags: ['Slot', 'AppointmentSlot'],
    }),

    setBookingTime: build.mutation<void, SetBookingTimeBody>({
      query: ({ appointmentId, startTime }) => ({
        url: `/appointments/${appointmentId}/time`,
        method: 'PATCH',
        body: { startTime },
      }),
      invalidatesTags: (_result, _error, { appointmentId }) => [
        'Slot',
        { type: 'Appointment', id: appointmentId },
        'Appointment',
      ],
    }),

    /* ------------------------------ queue ---------------------------- */
    getDoctorQueue: build.query<DoctorDayQueue | null, QueueDayArgs>({
      query: ({ doctorId, date }) => ({
        url: `/doctors/${doctorId}/queue`,
        method: 'GET',
        params: { date },
      }),
      providesTags: ['Queue'],
    }),

    startQueue: build.mutation<DoctorDayQueue, QueueDayArgs>({
      query: ({ doctorId, date }) => ({
        url: `/doctors/${doctorId}/queue/start`,
        method: 'POST',
        body: { date },
      }),
      invalidatesTags: ['Queue', 'Appointment'],
    }),

    advanceQueue: build.mutation<DoctorDayQueue, AdvanceQueueArgs>({
      query: ({ doctorId, date, completeCurrent }) => ({
        url: `/doctors/${doctorId}/queue/next`,
        method: 'POST',
        body: { date, completeCurrent },
      }),
      invalidatesTags: ['Queue', 'Appointment'],
    }),

    skipQueueBooking: build.mutation<DoctorDayQueue, QueueBookingArgs>({
      query: ({ doctorId, date, appointmentId }) => ({
        url: `/doctors/${doctorId}/queue/skip`,
        method: 'POST',
        body: { date, appointmentId },
      }),
      invalidatesTags: ['Queue'],
    }),

    recallQueueBooking: build.mutation<DoctorDayQueue, QueueBookingArgs>({
      query: ({ doctorId, date, appointmentId }) => ({
        url: `/doctors/${doctorId}/queue/recall`,
        method: 'POST',
        body: { date, appointmentId },
      }),
      invalidatesTags: ['Queue'],
    }),

    checkInQueueBooking: build.mutation<DoctorDayQueue, QueueBookingArgs>({
      query: ({ doctorId, date, appointmentId }) => ({
        url: `/doctors/${doctorId}/queue/check-in`,
        method: 'POST',
        body: { date, appointmentId },
      }),
      invalidatesTags: ['Queue', 'Appointment'],
    }),

    updateQueueSettings: build.mutation<DoctorDayQueue, UpdateQueueSettingsArgs>({
      query: ({ doctorId, date, trackCurrentOrder }) => ({
        url: `/doctors/${doctorId}/queue/settings`,
        method: 'PATCH',
        body: { date, trackCurrentOrder },
      }),
      invalidatesTags: ['Queue'],
    }),
  }),
});

export const {
  useGetDoctorsInfiniteQuery,
  useGetDoctorQuery,
  useCreateDoctorMutation,
  useUpdateDoctorMutation,
  useSetDoctorActiveMutation,
  useDeleteDoctorMutation,
  useGetDoctorAppointmentsInfiniteQuery,
  useGetDoctorServicesQuery,
  useUpdateDoctorServicesMutation,
  useGetAvailabilityRulesQuery,
  useCreateAvailabilityRuleMutation,
  useUpdateAvailabilityRuleMutation,
  useDeleteAvailabilityRuleMutation,
  useGenerateRuleSlotsMutation,
  useGetScheduleDaysQuery,
  useGetScheduleDayQuery,
  useSetSlotBlockedMutation,
  useSetBookingTimeMutation,
  useGetDoctorQueueQuery,
  useStartQueueMutation,
  useAdvanceQueueMutation,
  useSkipQueueBookingMutation,
  useRecallQueueBookingMutation,
  useCheckInQueueBookingMutation,
  useUpdateQueueSettingsMutation,
} = doctorsApi;
