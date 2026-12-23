import api from '@/apis';
import {
  RoutableStaffEvent,
  StaffAssistantOverview,
  StaffAssistantSettings,
  UpdateStaffAssistantSettingsBody,
} from '@/apis/@types/assistant';
import { ID } from '@/apis/@types/common';
import { SuccessResponse } from '@/apis/@types/general';

/** Team assistant (admin only): WhatsApp alerts sent to staff about clinic events. */
export const assistantApi = api.injectEndpoints({
  endpoints: (build) => ({
    getStaffAssistant: build.query<StaffAssistantOverview, void>({
      query: () => ({ url: '/staff-assistant', method: 'GET' }),
      providesTags: ['StaffAssistant', 'MemberWhatsapp'],
    }),

    updateStaffAssistantSettings: build.mutation<
      StaffAssistantSettings,
      UpdateStaffAssistantSettingsBody
    >({
      query: (body) => ({ url: '/staff-assistant/settings', method: 'PATCH', body }),
      invalidatesTags: ['StaffAssistant'],
    }),

    setMemberAssistantEnabled: build.mutation<
      SuccessResponse,
      { memberId: ID; assistantEnabled: boolean }
    >({
      query: ({ memberId, assistantEnabled }) => ({
        url: `/staff-assistant/members/${memberId}`,
        method: 'PATCH',
        body: { assistantEnabled },
      }),
      invalidatesTags: ['StaffAssistant'],
    }),

    unlinkMemberWhatsapp: build.mutation<SuccessResponse, ID>({
      query: (memberId) => ({
        url: `/staff-assistant/members/${memberId}/whatsapp`,
        method: 'DELETE',
      }),
      invalidatesTags: ['MemberWhatsapp'],
    }),

    setEventRecipients: build.mutation<
      SuccessResponse,
      { event: RoutableStaffEvent; memberIds: ID[] }
    >({
      query: ({ event, memberIds }) => ({
        url: `/staff-assistant/events/${event}`,
        method: 'PUT',
        body: { memberIds },
      }),
      invalidatesTags: ['StaffAssistant'],
    }),
  }),
});

export const {
  useGetStaffAssistantQuery,
  useUpdateStaffAssistantSettingsMutation,
  useSetMemberAssistantEnabledMutation,
  useUnlinkMemberWhatsappMutation,
  useSetEventRecipientsMutation,
} = assistantApi;
