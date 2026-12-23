import { StaffRole } from '@/apis/@types/common';
import { USERS } from '@/apis/mocks/seed';
import loginHandler from '@/utils/loginHandler';

/**
 * DEV ONLY — one-tap sign-in as a seeded dummy user (see `apis/mocks`), so the
 * UI can be reviewed before the API exists. Typing any email/password on the
 * login form also works: an email containing "doctor" or "staff" picks that role.
 *
 * TODO(integration): delete this file, `apis/mocks/` and the preview buttons on
 * the login screen once the auth endpoints are live.
 */
export default async function devPreviewSession(role: StaffRole) {
  if (!__DEV__) return;

  const user = role === 'DOCTOR' ? USERS.doctor : role === 'STAFF' ? USERS.staff : USERS.admin;
  await loginHandler({
    token: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
    userInfo: user,
  });
  return user;
}
