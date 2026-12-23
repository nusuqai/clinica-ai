/** The signed-in user as the mock "server" sees it. TEMPORARY — see apis/mocks/router.ts. */
import { User } from '@/apis/services/auth/types';
import { USERS } from './seed';

let current: User | null = null;

export const setMockUser = (user: User | null | undefined) => {
  current = user ?? null;
};

/** The current user, or the seeded admin when nobody is signed in yet. */
export const mockUser = (): User => current ?? USERS.admin;
export const isMockDoctor = () => mockUser().role === 'DOCTOR';
/** The signed-in doctor's id (doctor shell), or the first doctor. */
export const mockDoctorId = () => mockUser().doctorId ?? 'doc-1';
