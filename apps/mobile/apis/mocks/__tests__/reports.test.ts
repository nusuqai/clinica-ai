import routes from '../handlers/reports';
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

describe('reports mocks', () => {
  it('scales the overview with the period', async () => {
    const week = await call('GET', '/reports/overview', { params: { days: 7 } });
    const month = await call('GET', '/reports/overview', { params: { days: 30 } });
    const quarter = await call('GET', '/reports/overview', { params: { days: 90 } });
    expect(week.totals.appointments).toBeLessThan(month.totals.appointments);
    expect(month.totals.appointments).toBeLessThan(quarter.totals.appointments);
    expect(month.appointmentStatus).toHaveLength(5);
    expect(month.catalog.topServices.length).toBeGreaterThan(0);
    expect(month.catalog.packages).toHaveLength(4);
    expect(month.catalog.offers.length).toBeGreaterThan(0);
    expect(typeof month.catalog.serviceRevenue).toBe('string');
    expect(month.aiUnits.remaining).toBe(1840);
    expect(month.doctorWorkloads.length).toBe(5);
  });

  it('exports patients', async () => {
    const file = await call('POST', '/reports/patients-export', { body: { from: '2026-01-01' } });
    expect(file.url).toBe('https://example.com/exports/patients.xlsx');
    expect(file.fileName).toMatch(/\.xlsx$/);
  });

  it('reads and updates the daily WhatsApp report', async () => {
    const settings = await call('GET', '/reports/daily-whatsapp');
    expect(settings.candidates.length).toBe(6);
    expect(settings.candidates.some((c: any) => !c.hasReportsPermission)).toBe(true);
    expect(settings.candidates.some((c: any) => !c.whatsappLinked)).toBe(true);
    const updated = await call('PUT', '/reports/daily-whatsapp', {
      body: { enabled: false, sendMinute: 1200, coverage: 'YESTERDAY', recipientIds: ['mem-1'] },
    });
    expect(updated.enabled).toBe(false);
    expect(updated.coverage).toBe('YESTERDAY');
    expect(updated.recipients.map((r: any) => r.memberId)).toEqual(['mem-1']);
  });
});
