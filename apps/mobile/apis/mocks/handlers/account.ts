/** Dummy-data routes for my account. TEMPORARY — see apis/mocks/router.ts. */
import { MyProfile, UpdateMyProfileBody } from '@/apis/services/account/types';
import { MockRoute } from '../router';
import { CLINIC, MEMBERS, SERVICES, appointmentsOfDoctor, findDoctor } from '../seed';
import { mockUser } from '../session';
import { readBody } from '../utils';

const overrides: Record<string, Partial<MyProfile>> = {};

const profile = (): MyProfile => {
  const user = mockUser();
  const member = MEMBERS.find((m) => m.profileId === user.id);
  const doctor = user.doctorId ? findDoctor(user.doctorId) : null;
  return {
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    clinicName: CLINIC.name,
    createdAt: member?.createdAt ?? new Date().toISOString(),
    bio: doctor?.bio ?? null,
    services: doctor
      ? SERVICES.filter((s) => s.doctorIds.includes(doctor.id)).map((s) => ({
          id: s.id,
          name: s.name,
        }))
      : [],
    appointmentsCount: doctor ? appointmentsOfDoctor(doctor.id).length : null,
    ...overrides[user.id],
  };
};

const routes: MockRoute[] = [
  { method: 'GET', path: '/me/profile', handler: profile },
  {
    method: 'PATCH',
    path: '/me/profile',
    handler: ({ body }) => {
      const changes = readBody<UpdateMyProfileBody>(body);
      overrides[mockUser().id] = { ...overrides[mockUser().id], ...changes } as Partial<MyProfile>;
      return profile();
    },
  },
];

export default routes;
