import { User } from '@/apis/services/auth/types';
import { getHomeRoute, hasAnyPermission, hasPermission } from '../permissions';

const baseUser: User = {
  id: 'u1',
  fullName: 'Test User',
  email: 'test@example.com',
  phone: null,
  avatarUrl: null,
  role: 'STAFF',
  permissions: ['appointments'],
  allBranches: true,
  branchIds: [],
  doctorId: null,
  assistantEnabled: false,
  clinic: { id: 'c1', name: 'Clinic', slug: 'clinic', kind: 'CENTER', logoUrl: null },
};

describe('hasPermission', () => {
  it('denies everything without a user', () => {
    expect(hasPermission(null, 'appointments')).toBe(false);
  });

  it('grants an admin every permission', () => {
    expect(hasPermission({ ...baseUser, role: 'ADMIN', permissions: [] }, 'reports')).toBe(true);
  });

  it('grants staff only what their role lists', () => {
    expect(hasPermission(baseUser, 'appointments')).toBe(true);
    expect(hasPermission(baseUser, 'reports')).toBe(false);
  });

  it('gives doctors no admin permissions', () => {
    expect(
      hasPermission({ ...baseUser, role: 'DOCTOR', permissions: ['reports'] }, 'reports')
    ).toBe(false);
  });
});

describe('hasAnyPermission', () => {
  it('passes when one key matches', () => {
    expect(hasAnyPermission(baseUser, ['reports', 'appointments'])).toBe(true);
    expect(hasAnyPermission(baseUser, ['reports', 'clinic'])).toBe(false);
  });
});

describe('getHomeRoute', () => {
  it('sends doctors to the doctor shell and others to the admin shell', () => {
    expect(getHomeRoute({ ...baseUser, role: 'DOCTOR' })).toBe('/doctor/home');
    expect(getHomeRoute(baseUser)).toBe('/admin/home');
    expect(getHomeRoute({ ...baseUser, role: 'ADMIN' })).toBe('/admin/home');
  });
});
