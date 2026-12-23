import routes from '../handlers/assistant';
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

describe('assistant mocks', () => {
  it('returns the overview', async () => {
    const overview = await call('GET', '/staff-assistant');
    expect(overview.settings).toMatchObject({ enabled: true, batchMinutes: 5 });
    expect(overview.members.length).toBeGreaterThan(0);
    expect(overview.eventRecipients).toHaveLength(7);
  });

  it('applies mutations in memory', async () => {
    expect(
      (await call('PATCH', '/staff-assistant/settings', { body: { batchMinutes: 10 } }))
        .batchMinutes
    ).toBe(10);
    await call('PATCH', '/staff-assistant/members/mem-4', { body: { assistantEnabled: true } });
    await call('DELETE', '/staff-assistant/members/mem-1/whatsapp');
    await call('PUT', '/staff-assistant/events/DAILY_REPORT', { body: { memberIds: ['mem-1'] } });
    const overview = await call('GET', '/staff-assistant');
    const member = (id: string) =>
      overview.members.find((m: { memberId: string }) => m.memberId === id);
    expect(member('mem-4').assistantEnabled).toBe(true);
    expect(member('mem-1').whatsappLinked).toBe(false);
    expect(
      overview.eventRecipients.find((r: { event: string }) => r.event === 'DAILY_REPORT').memberIds
    ).toEqual(['mem-1']);
  });
});
