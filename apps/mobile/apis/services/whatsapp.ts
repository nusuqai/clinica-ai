import api from '@/apis';
import { AppointmentTemplatePurpose, ID } from '@/apis/@types/common';
import { SuccessResponse } from '@/apis/@types/general';
import {
  ApprovedTemplate,
  AppointmentTemplate,
  CreateWhatsappNumberBody,
  HistorySync,
  MemberWhatsappLink,
  PairingCodeBody,
  PairingCodeResponse,
  SaveAppointmentTemplateBody,
  WhatsappAutomation,
  WhatsappConnectionState,
  WhatsappNumber,
} from '@/apis/@types/whatsapp';

const NUMBERS_LIST = { type: 'WhatsappNumber' as const, id: 'LIST' };

/**
 * WhatsApp: automated appointment messages, the clinic's numbers (permission
 * `whatsapp`) and the signed-in member's own linked number (everyone).
 */
export const whatsappApi = api.injectEndpoints({
  endpoints: (build) => ({
    // Automation ------------------------------------------------------------
    getWhatsappAutomation: build.query<WhatsappAutomation, void>({
      query: () => ({ url: '/whatsapp/automation', method: 'GET' }),
      providesTags: ['WhatsappTemplate'],
    }),

    getApprovedTemplates: build.query<ApprovedTemplate[], void>({
      query: () => ({ url: '/whatsapp/templates/approved', method: 'GET' }),
      providesTags: [{ type: 'WhatsappTemplate', id: 'APPROVED' }],
    }),

    saveAppointmentTemplate: build.mutation<AppointmentTemplate, SaveAppointmentTemplateBody>({
      query: ({ purpose, ...body }) => ({
        url: `/whatsapp/automation/${purpose}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['WhatsappTemplate'],
    }),

    deleteAppointmentTemplate: build.mutation<SuccessResponse, AppointmentTemplatePurpose>({
      query: (purpose) => ({ url: `/whatsapp/automation/${purpose}`, method: 'DELETE' }),
      invalidatesTags: ['WhatsappTemplate'],
    }),

    // Numbers ---------------------------------------------------------------
    getWhatsappNumbers: build.query<WhatsappNumber[], void>({
      query: () => ({ url: '/whatsapp/numbers', method: 'GET' }),
      providesTags: [NUMBERS_LIST],
    }),

    /** Creates a WhatsApp Web number waiting to be linked (QR / pairing code). */
    createWhatsappNumber: build.mutation<WhatsappNumber, CreateWhatsappNumberBody>({
      query: (body) => ({ url: '/whatsapp/numbers', method: 'POST', body }),
      invalidatesTags: [NUMBERS_LIST, 'WhatsappTemplate'],
    }),

    /** Starts a new link session for an unlinked/disconnected number. */
    relinkWhatsappNumber: build.mutation<WhatsappNumber, ID>({
      query: (id) => ({ url: `/whatsapp/numbers/${id}/link`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [NUMBERS_LIST, { type: 'WhatsappNumber', id }],
    }),

    getWhatsappConnection: build.query<WhatsappConnectionState, ID>({
      query: (id) => ({ url: `/whatsapp/numbers/${id}/connection`, method: 'GET' }),
      providesTags: (_r, _e, id) => [{ type: 'WhatsappNumber', id }],
    }),

    requestPairingCode: build.mutation<PairingCodeResponse, { id: ID; body: PairingCodeBody }>({
      query: ({ id, body }) => ({
        url: `/whatsapp/numbers/${id}/pairing-code`,
        method: 'POST',
        body,
      }),
    }),

    setPrimaryWhatsappNumber: build.mutation<WhatsappNumber, ID>({
      query: (id) => ({ url: `/whatsapp/numbers/${id}/primary`, method: 'PATCH' }),
      invalidatesTags: [NUMBERS_LIST],
    }),

    unlinkWhatsappNumber: build.mutation<WhatsappNumber, ID>({
      query: (id) => ({ url: `/whatsapp/numbers/${id}/unlink`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [
        NUMBERS_LIST,
        { type: 'WhatsappNumber', id },
        'WhatsappTemplate',
      ],
    }),

    deleteWhatsappNumber: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/whatsapp/numbers/${id}`, method: 'DELETE' }),
      invalidatesTags: [NUMBERS_LIST, 'WhatsappTemplate'],
    }),

    // History sync (last 90 days) -------------------------------------------
    getHistorySync: build.query<HistorySync | null, ID>({
      query: (id) => ({ url: `/whatsapp/numbers/${id}/history-sync`, method: 'GET' }),
      providesTags: (_r, _e, id) => [{ type: 'WhatsappNumber', id: `SYNC_${id}` }],
    }),

    startHistorySync: build.mutation<HistorySync, ID>({
      query: (id) => ({ url: `/whatsapp/numbers/${id}/history-sync/start`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [NUMBERS_LIST, { type: 'WhatsappNumber', id: `SYNC_${id}` }],
    }),

    stopHistorySync: build.mutation<HistorySync, ID>({
      query: (id) => ({ url: `/whatsapp/numbers/${id}/history-sync/stop`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [NUMBERS_LIST, { type: 'WhatsappNumber', id: `SYNC_${id}` }],
    }),

    resumeHistorySync: build.mutation<HistorySync, ID>({
      query: (id) => ({ url: `/whatsapp/numbers/${id}/history-sync/resume`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [NUMBERS_LIST, { type: 'WhatsappNumber', id: `SYNC_${id}` }],
    }),

    // My WhatsApp -----------------------------------------------------------
    getMyWhatsapp: build.query<MemberWhatsappLink, void>({
      query: () => ({ url: '/me/whatsapp', method: 'GET' }),
      providesTags: ['MemberWhatsapp'],
    }),

    /** Issues a new link code (also used to link another number). */
    createMyWhatsappLinkCode: build.mutation<MemberWhatsappLink, void>({
      query: () => ({ url: '/me/whatsapp/link-code', method: 'POST' }),
      invalidatesTags: ['MemberWhatsapp'],
    }),

    unlinkMyWhatsapp: build.mutation<SuccessResponse, void>({
      query: () => ({ url: '/me/whatsapp', method: 'DELETE' }),
      invalidatesTags: ['MemberWhatsapp', 'ReportSettings'],
    }),
  }),
});

export const {
  useGetWhatsappAutomationQuery,
  useGetApprovedTemplatesQuery,
  useSaveAppointmentTemplateMutation,
  useDeleteAppointmentTemplateMutation,
  useGetWhatsappNumbersQuery,
  useCreateWhatsappNumberMutation,
  useRelinkWhatsappNumberMutation,
  useGetWhatsappConnectionQuery,
  useRequestPairingCodeMutation,
  useSetPrimaryWhatsappNumberMutation,
  useUnlinkWhatsappNumberMutation,
  useDeleteWhatsappNumberMutation,
  useGetHistorySyncQuery,
  useStartHistorySyncMutation,
  useStopHistorySyncMutation,
  useResumeHistorySyncMutation,
  useGetMyWhatsappQuery,
  useCreateMyWhatsappLinkCodeMutation,
  useUnlinkMyWhatsappMutation,
} = whatsappApi;
