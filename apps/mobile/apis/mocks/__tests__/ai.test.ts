import routes from '../handlers/ai';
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

describe('ai mocks', () => {
  it('reads and updates the settings', async () => {
    const settings = await call('GET', '/ai/settings');
    expect(settings).toMatchObject({
      debounceSeconds: 20,
      unitBalance: 1840,
      lowUnitsThreshold: 500,
    });
    const updated = await call('PATCH', '/ai/settings', {
      body: { voiceReplyEnabled: false, debounceSeconds: 300 },
    });
    expect(updated.voiceReplyEnabled).toBe(false);
    expect(updated.debounceSeconds).toBe(120);
  });

  it('returns 30 days of usage by default', async () => {
    const usage = await call('GET', '/ai/usage');
    expect(usage.daily).toHaveLength(30);
    expect(usage.byChannel).toHaveLength(2);
    expect(usage.byKind).toHaveLength(6);
    expect(usage.summary.consumed).toBe(
      usage.daily.reduce((total: number, d: any) => total + d.units, 0)
    );
    const week = await call('GET', '/ai/usage', { params: { days: 7 } });
    expect(week.daily).toHaveLength(7);
  });
});
