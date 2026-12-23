import routes from '../handlers/clinic';
import { createRouter } from '../router';

const resolve = createRouter(routes);

const call = async (
  method: string,
  url: string,
  extra: { params?: object; body?: unknown } = {}
): Promise<any> => {
  const { route, request } = resolve({ url, method, ...extra });
  if (!route) throw new Error(`no route ${method} ${url}`);
  return route.handler(request);
};

describe('clinic mocks', () => {
  it('reads and updates the clinic info', async () => {
    const info = await call('GET', '/clinic');
    expect(info.name).toBe('عيادات نور الحياة');
    expect(info.socials.length).toBe(4);
    const updated = await call('PUT', '/clinic', {
      body: {
        name: 'عيادات نور',
        description: null,
        phones: [{ type: 'MOBILE', number: '+201000000000', isPrimary: true }],
        socials: [],
      },
    });
    expect(updated).toMatchObject({ name: 'عيادات نور', socials: [] });
    expect((await call('GET', '/clinic')).phones).toHaveLength(1);
  });
});
