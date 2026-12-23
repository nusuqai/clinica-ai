import api from '@/apis';
import { ID } from '@/apis/@types/common';
import { PaginatedResponse } from '@/apis/@types/general';
import {
  GetKnowledgeDocsParams,
  KnowledgeDoc,
  KnowledgeDocListItem,
} from '@/apis/@types/knowledge';
import { PAGE_INFINITE_OPTIONS } from '@/apis/pagination';

/** Knowledge base documents (read-only for clinics; edited by the platform team). */
export const knowledgeApi = api.injectEndpoints({
  endpoints: (build) => ({
    getKnowledgeDocs: build.infiniteQuery<
      PaginatedResponse<KnowledgeDocListItem>,
      GetKnowledgeDocsParams,
      number
    >({
      infiniteQueryOptions: PAGE_INFINITE_OPTIONS,
      query: ({ queryArg, pageParam }) => ({
        url: '/knowledge',
        method: 'GET',
        params: { ...queryArg, page: pageParam },
      }),
      providesTags: [{ type: 'Knowledge', id: 'LIST' }],
    }),

    getKnowledgeDoc: build.query<KnowledgeDoc, ID>({
      query: (id) => ({ url: `/knowledge/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'Knowledge', id }],
    }),
  }),
});

export const { useGetKnowledgeDocsInfiniteQuery, useGetKnowledgeDocQuery } = knowledgeApi;
