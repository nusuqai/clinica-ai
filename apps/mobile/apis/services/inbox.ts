import api from '@/apis';
import { ID } from '@/apis/@types/common';
import { PaginatedResponse, SuccessResponse } from '@/apis/@types/general';
import {
  AddInternalNoteBody,
  AddMessageNoteBody,
  AssignConversationBody,
  CompleteReminderBody,
  ConversationDetail,
  ConversationListItem,
  CreateLabelBody,
  CreateReminderBody,
  EscalateConversationBody,
  GetConversationsParams,
  GetMessagesParams,
  GetQuickRepliesParams,
  InboxCounts,
  InboxLabel,
  QuickReply,
  QuickReplyBody,
  ResolveEscalationBody,
  SendMessageBody,
  SendTemplateBody,
  SetAiEnabledBody,
  SetConversationLabelsBody,
  SetPinnedBody,
  ThreadEntry,
  WhatsappTemplateOption,
} from '@/apis/@types/inbox';
import { PAGE_INFINITE_OPTIONS } from '@/apis/pagination';

const conversationTags = (conversationId: ID) => [
  { type: 'Conversation' as const, id: conversationId },
  { type: 'Conversation' as const, id: 'LIST' },
];

/** Builds a multipart body for a quick reply (title/content + optional image). */
const quickReplyFormData = (body: QuickReplyBody) => {
  const form = new FormData();
  form.append('title', body.title);
  form.append('content', body.content);
  if (body.category) form.append('category', body.category);
  if (body.removeImage) form.append('removeImage', 'true');
  // React Native's FormData accepts { uri, name, type } file parts.
  if (body.image) form.append('image', body.image as unknown as Blob);
  return form;
};

/**
 * Inbox: conversation list, thread, replies, notes, assignment, escalation,
 * reminders, personal labels, quick replies and WhatsApp templates.
 * The backend scopes everything by the member's clinic and branches.
 */
export const inboxApi = api.injectEndpoints({
  endpoints: (build) => ({
    getConversations: build.infiniteQuery<
      PaginatedResponse<ConversationListItem>,
      GetConversationsParams,
      number
    >({
      infiniteQueryOptions: PAGE_INFINITE_OPTIONS,
      query: ({ queryArg, pageParam }) => ({
        url: '/inbox/conversations',
        method: 'GET',
        params: { ...queryArg, page: pageParam },
      }),
      providesTags: [{ type: 'Conversation', id: 'LIST' }],
    }),

    getInboxCounts: build.query<InboxCounts, void>({
      query: () => ({ url: '/inbox/counts', method: 'GET' }),
      providesTags: [{ type: 'Conversation', id: 'LIST' }],
    }),

    getConversation: build.query<ConversationDetail, ID>({
      query: (id) => ({ url: `/inbox/conversations/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'Conversation', id }],
    }),

    /** Thread entries (messages + internal notes), newest first; next pages are older. */
    getMessages: build.infiniteQuery<PaginatedResponse<ThreadEntry>, GetMessagesParams, number>({
      infiniteQueryOptions: PAGE_INFINITE_OPTIONS,
      query: ({ queryArg: { conversationId, ...params }, pageParam }) => ({
        url: `/inbox/conversations/${conversationId}/messages`,
        method: 'GET',
        params: { ...params, page: pageParam },
      }),
      providesTags: (_result, _error, { conversationId }) => [
        { type: 'Message', id: conversationId },
      ],
    }),

    markConversationRead: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/inbox/conversations/${id}/read`, method: 'POST' }),
      invalidatesTags: [{ type: 'Conversation', id: 'LIST' }],
    }),

    sendMessage: build.mutation<SuccessResponse, SendMessageBody>({
      query: ({ conversationId, file, ...fields }) => {
        const url = `/inbox/conversations/${conversationId}/messages`;
        if (!file) return { url, method: 'POST', body: fields };
        const body = new FormData();
        body.append('type', fields.type);
        body.append('content', fields.content);
        if (fields.replyToId) body.append('replyToId', fields.replyToId);
        if (fields.senderNumberId) body.append('senderNumberId', fields.senderNumberId);
        if (fields.durationSec) body.append('durationSec', String(fields.durationSec));
        if (fields.quickReplyId) body.append('quickReplyId', fields.quickReplyId);
        // React Native's FormData accepts { uri, name, type } file parts.
        body.append('file', file as unknown as Blob);
        return { url, method: 'POST', body };
      },
      invalidatesTags: (_result, _error, { conversationId, quickReplyId }) => [
        { type: 'Message', id: conversationId },
        ...conversationTags(conversationId),
        ...(quickReplyId ? [{ type: 'QuickReply' as const, id: 'LIST' }] : []),
      ],
    }),

    sendTemplate: build.mutation<SuccessResponse, SendTemplateBody>({
      query: ({ conversationId, ...body }) => ({
        url: `/inbox/conversations/${conversationId}/templates/send`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { conversationId }) => [
        { type: 'Message', id: conversationId },
        ...conversationTags(conversationId),
      ],
    }),

    getApprovedTemplates: build.query<WhatsappTemplateOption[], ID>({
      query: (conversationId) => ({
        url: `/inbox/conversations/${conversationId}/templates`,
        method: 'GET',
      }),
      providesTags: ['WhatsappTemplate'],
    }),

    addInternalNote: build.mutation<SuccessResponse, AddInternalNoteBody>({
      query: ({ conversationId, content }) => ({
        url: `/inbox/conversations/${conversationId}/notes`,
        method: 'POST',
        body: { content },
      }),
      invalidatesTags: (_result, _error, { conversationId }) => [
        { type: 'Message', id: conversationId },
      ],
    }),

    addMessageNote: build.mutation<SuccessResponse, AddMessageNoteBody>({
      query: ({ conversationId, messageId, ...body }) => ({
        url: `/inbox/conversations/${conversationId}/messages/${messageId}/notes`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { conversationId }) => [
        { type: 'Message', id: conversationId },
      ],
    }),

    setAiEnabled: build.mutation<SuccessResponse, SetAiEnabledBody>({
      query: ({ conversationId, sessionId, aiEnabled }) => ({
        url: `/inbox/conversations/${conversationId}/sessions/${sessionId}/ai`,
        method: 'PATCH',
        body: { aiEnabled },
      }),
      invalidatesTags: (_result, _error, { conversationId }) => [
        { type: 'Conversation', id: conversationId },
      ],
    }),

    setConversationPinned: build.mutation<SuccessResponse, SetPinnedBody>({
      query: ({ conversationId, isPinned }) => ({
        url: `/inbox/conversations/${conversationId}/pin`,
        method: isPinned ? 'POST' : 'DELETE',
      }),
      invalidatesTags: (_result, _error, { conversationId }) => conversationTags(conversationId),
    }),

    assignConversation: build.mutation<SuccessResponse, AssignConversationBody>({
      query: ({ conversationId, memberId }) => ({
        url: `/inbox/conversations/${conversationId}/assignee`,
        method: 'PUT',
        body: { memberId },
      }),
      invalidatesTags: (_result, _error, { conversationId }) => conversationTags(conversationId),
    }),

    assignConversationToMe: build.mutation<SuccessResponse, ID>({
      query: (conversationId) => ({
        url: `/inbox/conversations/${conversationId}/assignee/me`,
        method: 'PUT',
      }),
      invalidatesTags: (_result, _error, conversationId) => conversationTags(conversationId),
    }),

    escalateConversation: build.mutation<SuccessResponse, EscalateConversationBody>({
      query: ({ conversationId, ...body }) => ({
        url: `/inbox/conversations/${conversationId}/escalations`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { conversationId }) => conversationTags(conversationId),
    }),

    resolveEscalation: build.mutation<SuccessResponse, ResolveEscalationBody>({
      query: ({ conversationId, escalationId }) => ({
        url: `/inbox/conversations/${conversationId}/escalations/${escalationId}/resolve`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { conversationId }) => conversationTags(conversationId),
    }),

    createReminder: build.mutation<SuccessResponse, CreateReminderBody>({
      query: ({ conversationId, ...body }) => ({
        url: `/inbox/conversations/${conversationId}/reminders`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { conversationId }) => conversationTags(conversationId),
    }),

    completeReminder: build.mutation<SuccessResponse, CompleteReminderBody>({
      query: ({ conversationId, reminderId }) => ({
        url: `/inbox/conversations/${conversationId}/reminders/${reminderId}/done`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { conversationId }) => conversationTags(conversationId),
    }),

    setConversationLabels: build.mutation<SuccessResponse, SetConversationLabelsBody>({
      query: ({ conversationId, labelIds }) => ({
        url: `/inbox/conversations/${conversationId}/labels`,
        method: 'PUT',
        body: { labelIds },
      }),
      invalidatesTags: (_result, _error, { conversationId }) => conversationTags(conversationId),
    }),

    getLabels: build.query<InboxLabel[], void>({
      query: () => ({ url: '/inbox/labels', method: 'GET' }),
      providesTags: [{ type: 'InboxLabel', id: 'LIST' }],
    }),

    createLabel: build.mutation<InboxLabel, CreateLabelBody>({
      query: (body) => ({ url: '/inbox/labels', method: 'POST', body }),
      invalidatesTags: [{ type: 'InboxLabel', id: 'LIST' }],
    }),

    deleteLabel: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/inbox/labels/${id}`, method: 'DELETE' }),
      invalidatesTags: [
        { type: 'InboxLabel', id: 'LIST' },
        { type: 'Conversation', id: 'LIST' },
      ],
    }),

    getQuickReplies: build.query<QuickReply[], GetQuickRepliesParams | void>({
      query: (params) => ({
        url: '/inbox/quick-replies',
        method: 'GET',
        params: params ?? undefined,
      }),
      providesTags: [{ type: 'QuickReply', id: 'LIST' }],
    }),

    getQuickReply: build.query<QuickReply, ID>({
      query: (id) => ({ url: `/inbox/quick-replies/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'QuickReply', id }],
    }),

    createQuickReply: build.mutation<QuickReply, QuickReplyBody>({
      query: (body) => ({
        url: '/inbox/quick-replies',
        method: 'POST',
        body: quickReplyFormData(body),
      }),
      invalidatesTags: [{ type: 'QuickReply', id: 'LIST' }],
    }),

    updateQuickReply: build.mutation<QuickReply, { id: ID; body: QuickReplyBody }>({
      query: ({ id, body }) => ({
        url: `/inbox/quick-replies/${id}`,
        method: 'PATCH',
        body: quickReplyFormData(body),
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'QuickReply', id },
        { type: 'QuickReply', id: 'LIST' },
      ],
    }),

    deleteQuickReply: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/inbox/quick-replies/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'QuickReply', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetConversationsInfiniteQuery,
  useGetInboxCountsQuery,
  useGetConversationQuery,
  useGetMessagesInfiniteQuery,
  useMarkConversationReadMutation,
  useSendMessageMutation,
  useSendTemplateMutation,
  useGetApprovedTemplatesQuery,
  useAddInternalNoteMutation,
  useAddMessageNoteMutation,
  useSetAiEnabledMutation,
  useSetConversationPinnedMutation,
  useAssignConversationMutation,
  useAssignConversationToMeMutation,
  useEscalateConversationMutation,
  useResolveEscalationMutation,
  useCreateReminderMutation,
  useCompleteReminderMutation,
  useSetConversationLabelsMutation,
  useGetLabelsQuery,
  useCreateLabelMutation,
  useDeleteLabelMutation,
  useGetQuickRepliesQuery,
  useGetQuickReplyQuery,
  useCreateQuickReplyMutation,
  useUpdateQuickReplyMutation,
  useDeleteQuickReplyMutation,
} = inboxApi;
