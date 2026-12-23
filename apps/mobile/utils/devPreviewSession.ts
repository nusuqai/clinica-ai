import { StaffRole } from '@/apis/@types/common';
import { ALL_PERMISSIONS, User } from '@/apis/services/auth/types';
import loginHandler from '@/utils/loginHandler';

/**
 * DEV ONLY — signs in without a backend so the UI can be reviewed before the
 * API exists. It creates a session for the chosen role and no clinic data:
 * every screen still loads its data through RTK Query and shows its real
 * loading / empty / error states.
 *
 * TODO(integration): delete this file and the preview buttons on the login
 * screen once the auth endpoints are live.
 */
export default async function devPreviewSession(role: StaffRole) {
  if (!__DEV__) return;

  const user: User = {
    id: 'dev-preview',
    fullName: role === 'DOCTOR' ? 'Doctor preview' : 'Admin preview',
    email: 'preview@clinica.dev',
    phone: null,
    avatarUrl: null,
    role,
    permissions: role === 'DOCTOR' ? [] : ALL_PERMISSIONS,
    allBranches: true,
    branchIds: [],
    doctorId: role === 'DOCTOR' ? 'dev-preview-doctor' : null,
    assistantEnabled: false,
    clinic: {
      id: 'dev-preview-clinic',
      name: 'Clinica',
      slug: 'preview',
      kind: 'CENTER',
      logoUrl: null,
    },
  };

  await loginHandler({ token: 'dev-preview-token', userInfo: user });
  return user;
}
