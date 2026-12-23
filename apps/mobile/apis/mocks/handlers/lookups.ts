/** Dummy-data routes for shared pickers. TEMPORARY — see apis/mocks/router.ts. */
import {
  BranchOption,
  CategoryOption,
  DoctorOption,
  PackageOption,
  ServiceOption,
  SpecialtyOption,
  TeamMemberOption,
} from '@/apis/services/lookups/types';
import { MockRoute } from '../router';
import {
  BRANCHES,
  CATEGORIES,
  DOCTORS,
  MEMBERS,
  PACKAGES,
  SERVICES,
  SPECIALTIES,
  findCategory,
  specialtyName,
} from '../seed';

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/lookups/branches',
    handler: (): BranchOption[] =>
      BRANCHES.filter((b) => b.isActive).map(({ id, name, isMain }) => ({ id, name, isMain })),
  },
  {
    method: 'GET',
    path: '/lookups/doctors',
    handler: ({ query }): DoctorOption[] =>
      DOCTORS.filter((d) => query.activeOnly !== 'true' || d.isActive).map((d) => ({
        id: d.id,
        fullName: d.fullName,
        specialtyName: specialtyName(d.specialtyId),
        isActive: d.isActive,
      })),
  },
  {
    method: 'GET',
    path: '/lookups/services',
    handler: ({ query }): ServiceOption[] =>
      SERVICES.filter(
        (s) =>
          (!query.doctorId || s.doctorIds.includes(query.doctorId)) &&
          (!query.kind || s.kind === query.kind) &&
          (query.bookableOnly !== 'true' || (s.isActive && s.kind !== 'OPERATION'))
      ).map((s) => ({
        id: s.id,
        name: s.name,
        kind: s.kind,
        categoryId: s.categoryId,
        categoryName: findCategory(s.categoryId).name,
        price: s.price,
        durationMin: s.durationMin,
        isActive: s.isActive,
      })),
  },
  { method: 'GET', path: '/lookups/specialties', handler: (): SpecialtyOption[] => SPECIALTIES },
  {
    method: 'GET',
    path: '/lookups/categories',
    handler: (): CategoryOption[] => CATEGORIES.map(({ id, name }) => ({ id, name })),
  },
  {
    method: 'GET',
    path: '/lookups/packages',
    handler: (): PackageOption[] =>
      PACKAGES.map(({ id, name, price, validityDays }) => ({ id, name, price, validityDays })),
  },
  {
    method: 'GET',
    path: '/lookups/team-members',
    handler: (): TeamMemberOption[] =>
      MEMBERS.map(({ id, fullName, role }) => ({ id, fullName, role })),
  },
];

export default routes;
