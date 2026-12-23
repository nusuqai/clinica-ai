import api from '@/apis';
import { Branch, BranchBody } from '@/apis/@types/branches';
import { ID } from '@/apis/@types/common';
import { SuccessResponse } from '@/apis/@types/general';

/**
 * Clinic branches. Listing/editing needs `clinic` or `branches` (branch-scoped
 * staff only get their branches); adding, deleting and choosing the main branch need `clinic`.
 */
export const branchesApi = api.injectEndpoints({
  endpoints: (build) => ({
    getBranches: build.query<Branch[], void>({
      query: () => ({ url: '/branches', method: 'GET' }),
      providesTags: (result) => [
        { type: 'Branch', id: 'LIST' },
        ...(result ?? []).map((branch) => ({ type: 'Branch' as const, id: branch.id })),
      ],
    }),

    getBranch: build.query<Branch, ID>({
      query: (id) => ({ url: `/branches/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'Branch', id }],
    }),

    createBranch: build.mutation<Branch, BranchBody>({
      query: (body) => ({ url: '/branches', method: 'POST', body }),
      invalidatesTags: ['Branch'],
    }),

    updateBranch: build.mutation<Branch, { id: ID; body: BranchBody }>({
      query: ({ id, body }) => ({ url: `/branches/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Branch'],
    }),

    setMainBranch: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/branches/${id}/main`, method: 'POST' }),
      invalidatesTags: ['Branch'],
    }),

    setBranchActive: build.mutation<Branch, { id: ID; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/branches/${id}/active`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: ['Branch'],
    }),

    deleteBranch: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/branches/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Branch', 'Doctor'],
    }),
  }),
});

export const {
  useGetBranchesQuery,
  useGetBranchQuery,
  useCreateBranchMutation,
  useUpdateBranchMutation,
  useSetMainBranchMutation,
  useSetBranchActiveMutation,
  useDeleteBranchMutation,
} = branchesApi;
