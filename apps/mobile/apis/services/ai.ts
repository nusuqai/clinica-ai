import api from '@/apis';
import { AiSettings, AiUsageParams, AiUsageReport, UpdateAiSettingsBody } from '@/apis/@types/ai';

/** AI assistant settings and unit usage (permission `agent`). */
export const aiApi = api.injectEndpoints({
  endpoints: (build) => ({
    getAiSettings: build.query<AiSettings, void>({
      query: () => ({ url: '/ai/settings', method: 'GET' }),
      providesTags: ['AiSettings'],
    }),

    updateAiSettings: build.mutation<AiSettings, UpdateAiSettingsBody>({
      query: (body) => ({ url: '/ai/settings', method: 'PATCH', body }),
      invalidatesTags: ['AiSettings', 'Dashboard'],
    }),

    getAiUsage: build.query<AiUsageReport, AiUsageParams | void>({
      query: (params) => ({ url: '/ai/usage', method: 'GET', params: params ?? undefined }),
      providesTags: ['AiUsage'],
    }),
  }),
});

export const { useGetAiSettingsQuery, useUpdateAiSettingsMutation, useGetAiUsageQuery } = aiApi;
