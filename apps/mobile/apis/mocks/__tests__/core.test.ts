import routes from '../handlers';
import { createRouter } from '../router';
import { setMockUser } from '../session';
import { USERS } from '../seed';

const resolve = createRouter(routes);
const call = async (
  method: string,
  url: string,
  extra: { params?: object; body?: unknown } = {}
) => {
  const { route, request } = resolve({ url, method, ...extra });
  if (!route) throw new Error(`no route ${method} ${url}`);
  return route.handler(request) as Promise<any> | any;
};

describe('mock router', () => {
  it('prefers static segments over params', () => {
    expect(resolve({ url: '/patients/search', method: 'GET' }).route?.path).toBe(
      '/patients/search'
    );
    expect(resolve({ url: '/patients/pt-1', method: 'GET' }).route?.path).toBe('/patients/:id');
  });

  it('merges the query string and params', () => {
    const { request } = resolve({
      url: '/patients?search=محمد',
      method: 'GET',
      params: { page: 2 },
    });
    expect(request.query).toEqual({ search: 'محمد', page: '2' });
  });

  it('returns no route for unknown paths', () => {
    expect(resolve({ url: '/nope', method: 'GET' }).route).toBeUndefined();
  });
});

describe('core handlers', () => {
  beforeEach(() => setMockUser(USERS.admin));

  it('logs in by email role', async () => {
    expect(
      (await call('POST', '/auth/login', { body: { email: 'doctor@x.com', password: '1' } })).user
        .role
    ).toBe('DOCTOR');
    expect(
      (await call('POST', '/auth/login', { body: { email: 'a@x.com', password: '1' } })).user.role
    ).toBe('ADMIN');
    await expect(call('POST', '/auth/login', { body: {} })).rejects.toThrow();
  });

  it('serves dashboards', async () => {
    expect((await call('GET', '/dashboard/admin')).recentActivity.length).toBeGreaterThan(0);
    setMockUser(USERS.doctor);
    expect((await call('GET', '/dashboard/doctor')).firstName).toBe('أحمد');
  });

  it('paginates and searches patients', async () => {
    const page1 = await call('GET', '/patients', { params: { page: 1 } });
    expect(page1.results).toHaveLength(20);
    expect(page1.next).not.toBeNull();
    const found = await call('GET', '/patients', { params: { search: 'نورهان' } });
    expect(found.results[0].fullName).toContain('نورهان');
    expect((await call('GET', '/patients/pt-1')).id).toBe('pt-1');
  });

  it('creates a patient that shows in the list', async () => {
    const { patient } = await call('POST', '/patients', {
      body: { fullName: 'مريض جديد', phone: '+201000' },
    });
    expect((await call('GET', `/patients/${patient.id}`)).fullName).toBe('مريض جديد');
  });

  it('serves lookups, profile and specialties', async () => {
    expect(
      (await call('GET', '/lookups/services', { params: { doctorId: 'doc-1' } })).length
    ).toBeGreaterThan(0);
    expect((await call('GET', '/me/profile')).clinicName).toBeTruthy();
    expect((await call('GET', '/specialties'))[0].doctorsCount).toBeGreaterThan(0);
  });
});
