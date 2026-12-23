import routes from '../handlers/knowledge';
import { createRouter } from '../router';

const resolve = createRouter(routes);
const call = async (
  method: string,
  url: string,
  extra: { params?: object; body?: unknown } = {}
) => {
  const { route, request } = resolve({ url, method, ...extra });
  if (!route) throw new Error(`no route ${method} ${url}`);
  return route.handler(request) as any;
};

describe('knowledge mocks', () => {
  it('lists, filters and searches documents', async () => {
    const all = await call('GET', '/knowledge', { params: { page: 1 } });
    expect(all.count).toBeGreaterThanOrEqual(12);
    expect(all.results.length).toBeGreaterThan(0);
    expect(all.results[0].content).toBeUndefined();
    const inactive = await call('GET', '/knowledge', { params: { isActive: false } });
    expect(inactive.count).toBeGreaterThan(0);
    expect(inactive.results.every((d: any) => !d.isActive)).toBe(true);
    const active = await call('GET', '/knowledge', { params: { isActive: true } });
    expect(active.count + inactive.count).toBe(all.count);
    const search = await call('GET', '/knowledge', { params: { search: 'الليزر' } });
    expect(search.count).toBeGreaterThan(0);
  });

  it('returns a document with markdown', async () => {
    const doc = await call('GET', '/knowledge/kb-1');
    expect(doc.content).toContain('# ');
    expect(doc.content).toContain('**');
    await expect(call('GET', '/knowledge/missing')).rejects.toBeTruthy();
  });
});
