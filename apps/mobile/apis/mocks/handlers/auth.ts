/** Dummy-data routes for auth. TEMPORARY — see apis/mocks/router.ts. */
import { LoginBody, LoginResponse } from '@/apis/services/auth/types';
import { MockRoute, mockError } from '../router';
import { USERS } from '../seed';
import { mockUser } from '../session';
import { ok, readBody } from '../utils';

/** Any password works. The email picks the role: "doctor…" → doctor, "staff…" → staff, else admin. */
const userForEmail = (email = '') => {
  const value = email.toLowerCase();
  if (value.includes('doctor') || value.includes('dr')) return USERS.doctor;
  if (value.includes('staff')) return USERS.staff;
  return USERS.admin;
};

const routes: MockRoute[] = [
  {
    method: 'POST',
    path: '/auth/login',
    handler: ({ body }): LoginResponse => {
      const { email, password } = readBody<LoginBody>(body);
      if (!email || !password) throw mockError(400, 'أدخل البريد الإلكتروني وكلمة المرور');
      return {
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        user: userForEmail(email),
      };
    },
  },
  { method: 'GET', path: '/auth/me', handler: () => mockUser() },
  { method: 'POST', path: '/auth/logout', handler: () => ok },
  { method: 'POST', path: '/auth/forgot-password', handler: () => ok },
  {
    method: 'POST',
    path: '/auth/refresh',
    handler: () => ({ accessToken: 'mock-access-token', refreshToken: 'mock-refresh-token' }),
  },
];

export default routes;
