/** Dummy-data routes for specialties. TEMPORARY — see apis/mocks/router.ts. */
import { Specialty, SpecialtyBody } from '@/apis/services/specialties/types';
import { MockRoute, mockError } from '../router';
import { DOCTORS, SPECIALTIES } from '../seed';
import { newId, ok, readBody } from '../utils';

const toSpecialty = (s: { id: string; name: string }): Specialty => ({
  ...s,
  doctorsCount: DOCTORS.filter((d) => d.specialtyId === s.id).length,
});

const routes: MockRoute[] = [
  { method: 'GET', path: '/specialties', handler: () => SPECIALTIES.map(toSpecialty) },
  {
    method: 'POST',
    path: '/specialties',
    handler: ({ body }) => {
      const specialty = { id: newId('sp'), name: readBody<SpecialtyBody>(body).name ?? '' };
      SPECIALTIES.push(specialty);
      return toSpecialty(specialty);
    },
  },
  {
    method: 'PATCH',
    path: '/specialties/:id',
    handler: ({ params, body }) => {
      const specialty = SPECIALTIES.find((s) => s.id === params.id);
      if (!specialty) throw mockError(404, 'التخصص غير موجود');
      specialty.name = readBody<SpecialtyBody>(body).name ?? specialty.name;
      return toSpecialty(specialty);
    },
  },
  {
    method: 'DELETE',
    path: '/specialties/:id',
    handler: ({ params }) => {
      const index = SPECIALTIES.findIndex((s) => s.id === params.id);
      if (index >= 0) SPECIALTIES.splice(index, 1);
      return ok;
    },
  },
];

export default routes;
