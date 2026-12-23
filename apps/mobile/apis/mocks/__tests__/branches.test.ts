import routes from '../handlers/branches';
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

describe('branches mocks', () => {
  it('lists and reads branches', async () => {
    const list = await call('GET', '/branches');
    expect(list).toHaveLength(3);
    expect(list[0]).toMatchObject({ id: 'br-1', isMain: true });
    expect(list[0].doctorCount).toBeGreaterThan(0);
    expect((await call('GET', '/branches/br-2')).phones.length).toBeGreaterThan(0);
  });

  it('applies mutations in memory', async () => {
    const created = await call('POST', '/branches', {
      body: {
        name: 'فرع التجمع',
        hasParking: false,
        phones: [{ type: 'MOBILE', number: '+201000000000', isPrimary: true }],
        hours: [],
      },
    });
    expect(created.phones[0].id).toBeTruthy();
    const updated = await call('PUT', `/branches/${created.id}`, {
      body: { name: 'فرع التجمع الخامس', hasParking: true, phones: [], hours: [] },
    });
    expect(updated.name).toBe('فرع التجمع الخامس');
    expect(
      (await call('PATCH', `/branches/${created.id}/active`, { body: { isActive: false } }))
        .isActive
    ).toBe(false);
    await call('POST', '/branches/br-2/main');
    expect((await call('GET', '/branches/br-2')).isMain).toBe(true);
    await call('POST', '/branches/br-1/main');
    expect((await call('DELETE', `/branches/${created.id}`)).success).toBe(true);
    expect(await call('GET', '/branches')).toHaveLength(3);
  });
});
