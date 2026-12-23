/** Dummy-data routes for the team feature. TEMPORARY — see apis/mocks/router.ts. */
import { SuccessResponse } from '@/apis/@types/general';
import {
  ClinicMember,
  ClinicRole,
  ClinicRoleBody,
  InviteMemberBody,
  UpdateMemberBody,
} from '@/apis/services/team/types';
import { MockRoute, mockError } from '../router';
import { CLINIC_ROLES, MEMBERS } from '../seed';
import { mockUser } from '../session';
import { newId, ok, readBody } from '../utils';

type StoredMember = Omit<ClinicMember, 'isMe' | 'clinicRoleName'> & { profileId: string };

const members: StoredMember[] = MEMBERS.map((m) => ({
  id: m.id,
  profileId: m.profileId,
  fullName: m.fullName,
  email: m.email,
  role: m.role,
  clinicRoleId: m.clinicRoleId,
  allBranches: m.allBranches,
  branchIds: m.branchIds,
  hasLoggedIn: m.hasLoggedIn,
  createdAt: m.createdAt,
}));

const roles: Omit<ClinicRole, 'membersCount'>[] = [
  ...CLINIC_ROLES.map((r) => ({ ...r, permissions: [...r.permissions] })),
  // A role with no members, so deleting a role can be tried.
  {
    id: 'role-4',
    name: 'محاسب',
    description: null,
    permissions: ['reports', 'patient_packages'],
  },
];

const toMember = (m: StoredMember): ClinicMember => {
  const { profileId, ...rest } = m;
  return {
    ...rest,
    clinicRoleName: roles.find((r) => r.id === m.clinicRoleId)?.name ?? null,
    isMe: profileId === mockUser().id,
  };
};

const toRole = (r: Omit<ClinicRole, 'membersCount'>): ClinicRole => ({
  ...r,
  membersCount: members.filter((m) => m.clinicRoleId === r.id).length,
});

const getMember = (id: string) => {
  const member = members.find((m) => m.id === id);
  if (!member) throw mockError(404, 'العضو غير موجود');
  return member;
};

const getRole = (id: string) => {
  const role = roles.find((r) => r.id === id);
  if (!role) throw mockError(404, 'الدور غير موجود');
  return role;
};

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/team/members',
    handler: (): ClinicMember[] => members.map(toMember),
  },
  {
    method: 'POST',
    path: '/team/members',
    handler: ({ body }): ClinicMember => {
      const data = readBody<InviteMemberBody>(body);
      if (data.email && members.some((m) => m.email === data.email))
        throw mockError(400, 'هذا البريد مضاف بالفعل للفريق');
      const id = newId('mem');
      const member: StoredMember = {
        id,
        profileId: `u-${id}`,
        fullName: data.fullName ?? '',
        email: data.email ?? '',
        role: data.role ?? 'STAFF',
        clinicRoleId: data.role === 'ADMIN' ? null : (data.clinicRoleId ?? null),
        allBranches: data.allBranches ?? true,
        branchIds: data.allBranches ? [] : (data.branchIds ?? []),
        hasLoggedIn: false,
        createdAt: new Date().toISOString(),
      };
      members.push(member);
      return toMember(member);
    },
  },
  {
    method: 'PATCH',
    path: '/team/members/:id',
    handler: ({ params, body }): ClinicMember => {
      const member = getMember(params.id);
      const data = readBody<UpdateMemberBody>(body);
      if (data.role !== undefined) member.role = data.role;
      if (data.clinicRoleId !== undefined) member.clinicRoleId = data.clinicRoleId;
      if (member.role === 'ADMIN') member.clinicRoleId = null;
      if (data.allBranches !== undefined) member.allBranches = data.allBranches;
      if (data.branchIds !== undefined) member.branchIds = data.branchIds;
      if (member.allBranches) member.branchIds = [];
      return toMember(member);
    },
  },
  {
    method: 'POST',
    path: '/team/members/:id/resend-invite',
    handler: ({ params }): SuccessResponse => {
      getMember(params.id);
      return ok;
    },
  },
  {
    method: 'DELETE',
    path: '/team/members/:id',
    handler: ({ params }): SuccessResponse => {
      const member = getMember(params.id);
      if (member.profileId === mockUser().id) throw mockError(400, 'لا يمكنك حذف نفسك');
      members.splice(members.indexOf(member), 1);
      return ok;
    },
  },
  {
    method: 'GET',
    path: '/team/roles',
    handler: (): ClinicRole[] => roles.map(toRole),
  },
  {
    method: 'GET',
    path: '/team/roles/:id',
    handler: ({ params }): ClinicRole => toRole(getRole(params.id)),
  },
  {
    method: 'POST',
    path: '/team/roles',
    handler: ({ body }): ClinicRole => {
      const data = readBody<ClinicRoleBody>(body);
      const role = {
        id: newId('role'),
        name: data.name ?? '',
        description: data.description ?? null,
        permissions: data.permissions ?? [],
      };
      roles.push(role);
      return toRole(role);
    },
  },
  {
    method: 'PATCH',
    path: '/team/roles/:id',
    handler: ({ params, body }): ClinicRole => {
      const role = getRole(params.id);
      const data = readBody<ClinicRoleBody>(body);
      if (data.name !== undefined) role.name = data.name;
      if (data.description !== undefined) role.description = data.description;
      if (data.permissions !== undefined) role.permissions = data.permissions;
      return toRole(role);
    },
  },
  {
    method: 'DELETE',
    path: '/team/roles/:id',
    handler: ({ params }): SuccessResponse => {
      const role = getRole(params.id);
      if (members.some((m) => m.clinicRoleId === role.id))
        throw mockError(400, 'لا يمكن حذف دور مرتبط بأعضاء. غيّر دور الأعضاء أولًا');
      roles.splice(roles.indexOf(role), 1);
      return ok;
    },
  },
];

export default routes;
