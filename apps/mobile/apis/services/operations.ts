import api from '@/apis';
import { ID, UploadFile } from '@/apis/@types/common';
import { PaginatedResponse, SuccessResponse } from '@/apis/@types/general';
import {
  AddOperationPaymentBody,
  ChangeOperationStatusBody,
  CreateOperationBody,
  GetOperationsParams,
  OperationConflictsParams,
  OperationCounts,
  OperationDetail,
  OperationListItem,
  OperationMessageKind,
  OperationMessagePreview,
  ScheduleOperationBody,
  SendOperationMessageBody,
  SurgeonConflict,
  UpdateOperationBody,
} from '@/apis/@types/operations';
import { PAGE_INFINITE_OPTIONS } from '@/apis/pagination';

type OperationTag = { type: 'Operation'; id: ID };

const operationTags = (id: ID): OperationTag[] => [
  { type: 'Operation', id },
  { type: 'Operation', id: 'LIST' },
];

/**
 * Surgery cases. Staff with `operations` manage every case of their branches;
 * a doctor gets a read-only list of the cases where they are the surgeon.
 */
export const operationsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getOperations: build.infiniteQuery<
      PaginatedResponse<OperationListItem>,
      GetOperationsParams,
      number
    >({
      infiniteQueryOptions: PAGE_INFINITE_OPTIONS,
      query: ({ queryArg, pageParam }) => ({
        url: '/operations',
        method: 'GET',
        params: { ...queryArg, page: pageParam },
      }),
      providesTags: [{ type: 'Operation', id: 'LIST' }],
    }),

    getOperationCounts: build.query<OperationCounts, { search?: string } | void>({
      query: (params) => ({
        url: '/operations/counts',
        method: 'GET',
        params: params ?? undefined,
      }),
      providesTags: [{ type: 'Operation', id: 'LIST' }],
    }),

    getPatientOperations: build.query<OperationListItem[], ID>({
      query: (patientId) => ({ url: `/patients/${patientId}/operations`, method: 'GET' }),
      providesTags: [{ type: 'Operation', id: 'LIST' }],
    }),

    getOperation: build.query<OperationDetail, ID>({
      query: (id) => ({ url: `/operations/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'Operation', id }],
    }),

    createOperation: build.mutation<OperationDetail, CreateOperationBody>({
      query: (body) => ({ url: '/operations', method: 'POST', body }),
      invalidatesTags: [{ type: 'Operation', id: 'LIST' }],
    }),

    updateOperation: build.mutation<OperationDetail, { id: ID; body: UpdateOperationBody }>({
      query: ({ id, body }) => ({ url: `/operations/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_result, _error, { id }) => operationTags(id),
    }),

    changeOperationStatus: build.mutation<
      OperationDetail,
      { id: ID; body: ChangeOperationStatusBody }
    >({
      query: ({ id, body }) => ({ url: `/operations/${id}/status`, method: 'POST', body }),
      invalidatesTags: (_result, _error, { id }) => operationTags(id),
    }),

    getOperationConflicts: build.query<SurgeonConflict[], OperationConflictsParams>({
      query: ({ id, ...params }) => ({
        url: `/operations/${id}/conflicts`,
        method: 'GET',
        params,
      }),
    }),

    scheduleOperation: build.mutation<OperationDetail, { id: ID; body: ScheduleOperationBody }>({
      query: ({ id, body }) => ({ url: `/operations/${id}/schedule`, method: 'POST', body }),
      invalidatesTags: (_result, _error, { id }) => [...operationTags(id), 'Slot', 'Appointment'],
    }),

    getOperationMessagePreview: build.query<
      OperationMessagePreview,
      { id: ID; kind: OperationMessageKind }
    >({
      query: ({ id, kind }) => ({
        url: `/operations/${id}/messages/preview`,
        method: 'GET',
        params: { kind },
      }),
    }),

    sendOperationMessage: build.mutation<
      SuccessResponse,
      { id: ID; body: SendOperationMessageBody }
    >({
      query: ({ id, body }) => ({ url: `/operations/${id}/messages`, method: 'POST', body }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Operation', id }, 'Conversation'],
    }),

    addOperationChecklistItems: build.mutation<OperationDetail, { id: ID; labels: string[] }>({
      query: ({ id, labels }) => ({
        url: `/operations/${id}/checklist`,
        method: 'POST',
        body: { labels },
      }),
      invalidatesTags: (_result, _error, { id }) => operationTags(id),
    }),

    toggleOperationChecklistItem: build.mutation<
      OperationDetail,
      { id: ID; itemId: ID; isDone: boolean }
    >({
      query: ({ id, itemId, isDone }) => ({
        url: `/operations/${id}/checklist/${itemId}`,
        method: 'PATCH',
        body: { isDone },
      }),
      invalidatesTags: (_result, _error, { id }) => operationTags(id),
    }),

    deleteOperationChecklistItem: build.mutation<OperationDetail, { id: ID; itemId: ID }>({
      query: ({ id, itemId }) => ({
        url: `/operations/${id}/checklist/${itemId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { id }) => operationTags(id),
    }),

    addOperationPayment: build.mutation<OperationDetail, { id: ID; body: AddOperationPaymentBody }>(
      {
        query: ({ id, body }) => ({ url: `/operations/${id}/payments`, method: 'POST', body }),
        invalidatesTags: (_result, _error, { id }) => [...operationTags(id), 'Report'],
      }
    ),

    uploadOperationAttachment: build.mutation<OperationDetail, { id: ID; file: UploadFile }>({
      query: ({ id, file }) => {
        const body = new FormData();
        // React Native's FormData accepts { uri, name, type } file parts.
        body.append('file', file as unknown as Blob);
        return { url: `/operations/${id}/attachments`, method: 'POST', body };
      },
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Operation', id }, 'Attachment'],
    }),

    deleteOperationAttachment: build.mutation<SuccessResponse, { id: ID; attachmentId: ID }>({
      query: ({ id, attachmentId }) => ({
        url: `/operations/${id}/attachments/${attachmentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Operation', id }, 'Attachment'],
    }),
  }),
});

export const {
  useGetOperationsInfiniteQuery,
  useGetOperationCountsQuery,
  useGetPatientOperationsQuery,
  useGetOperationQuery,
  useCreateOperationMutation,
  useUpdateOperationMutation,
  useChangeOperationStatusMutation,
  useGetOperationConflictsQuery,
  useScheduleOperationMutation,
  useGetOperationMessagePreviewQuery,
  useSendOperationMessageMutation,
  useAddOperationChecklistItemsMutation,
  useToggleOperationChecklistItemMutation,
  useDeleteOperationChecklistItemMutation,
  useAddOperationPaymentMutation,
  useUploadOperationAttachmentMutation,
  useDeleteOperationAttachmentMutation,
} = operationsApi;
