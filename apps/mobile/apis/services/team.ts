import api from '@/apis';
import { ID } from '@/apis/@types/common';
import { SuccessResponse } from '@/apis/@types/general';
import {
  ClinicMember,
  ClinicRole,
  ClinicRoleBody,
  InviteMemberBody,
  UpdateMemberBody,
} from '@/apis/@types/team';

const MEMBERS_LIST = { type: 'TeamMember', id: 'LIST' } as const;
const ROLES_LIST = { type: 'ClinicRole', id: 'LIST' } as const;

/** Team management (admin only): members, invites and custom roles. */
export const teamApi = api.injectEndpoints({
  endpoints: (build) => ({
    getTeamMembers: build.query<ClinicMember[], void>({
      query: () => ({ url: '/team/members', method: 'GET' }),
      providesTags: (result) => [
        MEMBERS_LIST,
        ...(result ?? []).map((member) => ({ type: 'TeamMember' as const, id: member.id })),
      ],
    }),

    inviteTeamMember: build.mutation<ClinicMember, InviteMemberBody>({
      query: (body) => ({ url: '/team/members', method: 'POST', body }),
      invalidatesTags: [MEMBERS_LIST, ROLES_LIST, 'StaffAssistant'],
    }),

    updateTeamMember: build.mutation<ClinicMember, { id: ID; body: UpdateMemberBody }>({
      query: ({ id, body }) => ({ url: `/team/members/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'TeamMember', id },
        MEMBERS_LIST,
        ROLES_LIST,
      ],
    }),

    resendTeamInvite: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/team/members/${id}/resend-invite`, method: 'POST' }),
    }),

    removeTeamMember: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/team/members/${id}`, method: 'DELETE' }),
      invalidatesTags: [MEMBERS_LIST, ROLES_LIST, 'StaffAssistant'],
    }),

    getClinicRoles: build.query<ClinicRole[], void>({
      query: () => ({ url: '/team/roles', method: 'GET' }),
      providesTags: (result) => [
        ROLES_LIST,
        ...(result ?? []).map((role) => ({ type: 'ClinicRole' as const, id: role.id })),
      ],
    }),

    getClinicRole: build.query<ClinicRole, ID>({
      query: (id) => ({ url: `/team/roles/${id}`, method: 'GET' }),
      providesTags: (_result, _error, id) => [{ type: 'ClinicRole', id }],
    }),

    createClinicRole: build.mutation<ClinicRole, ClinicRoleBody>({
      query: (body) => ({ url: '/team/roles', method: 'POST', body }),
      invalidatesTags: [ROLES_LIST],
    }),

    updateClinicRole: build.mutation<ClinicRole, { id: ID; body: ClinicRoleBody }>({
      query: ({ id, body }) => ({ url: `/team/roles/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'ClinicRole', id },
        ROLES_LIST,
        MEMBERS_LIST,
      ],
    }),

    deleteClinicRole: build.mutation<SuccessResponse, ID>({
      query: (id) => ({ url: `/team/roles/${id}`, method: 'DELETE' }),
      invalidatesTags: [ROLES_LIST],
    }),
  }),
});

export const {
  useGetTeamMembersQuery,
  useInviteTeamMemberMutation,
  useUpdateTeamMemberMutation,
  useResendTeamInviteMutation,
  useRemoveTeamMemberMutation,
  useGetClinicRolesQuery,
  useGetClinicRoleQuery,
  useCreateClinicRoleMutation,
  useUpdateClinicRoleMutation,
  useDeleteClinicRoleMutation,
} = teamApi;
