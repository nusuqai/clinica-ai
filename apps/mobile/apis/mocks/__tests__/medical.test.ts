import routes from '../handlers/medical';
import { createRouter } from '../router';
import { USERS } from '../seed';
import { setMockUser } from '../session';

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

describe('medical mocks', () => {
  beforeEach(() => setMockUser(USERS.admin));

  it('serves timelines and records', async () => {
    const timeline = await call('GET', '/patients/pt-1/treatment-records');
    expect(timeline.records.length).toBeGreaterThan(0);
    let withoutRecord = 0;
    for (let i = 1; i <= 30; i++) {
      withoutRecord += (await call('GET', `/patients/pt-${i}/treatment-records`))
        .visitsWithoutRecord.length;
    }
    expect(withoutRecord).toBeGreaterThan(0);
    const record = await call('GET', `/treatment-records/${timeline.records[0].id}`);
    expect(record.doctorName).toBeTruthy();
    const linked = timeline.records.find((r: { appointmentId: string | null }) => r.appointmentId);
    if (linked)
      expect((await call('GET', `/appointments/${linked.appointmentId}/treatment-record`)).id).toBe(
        linked.id
      );
    expect(await call('GET', '/appointments/apt-999/treatment-record')).toBeNull();
  });

  it('creates and updates a record', async () => {
    const created = await call('POST', '/treatment-records', {
      body: {
        patientId: 'pt-5',
        visitDate: '2026-12-20',
        diagnosis: 'التهاب لثة',
        procedures: [{ kind: 'EXAMINATION', name: 'كشف', cost: 300 }],
        prescriptions: [{ drugName: 'مضمضة' }],
      },
    });
    expect(created.procedures[0].cost).toBe('300');
    const updated = await call('PATCH', `/treatment-records/${created.id}`, {
      body: { visitDate: '2026-12-20', diagnosis: 'تعديل', procedures: [], prescriptions: [] },
    });
    expect(updated.revisionsCount).toBe(1);
  });

  it('serves and saves the health profile', async () => {
    const profile = await call('GET', '/patients/pt-2/health-profile');
    expect(profile.sections.length).toBeGreaterThanOrEqual(3);
    const types = new Set(
      profile.sections.flatMap((s: { questions: { type: string }[] }) =>
        s.questions.map((q) => q.type)
      )
    );
    expect(types.size).toBe(4);
    const saved = await call('PUT', '/patients/pt-2/health-profile', {
      body: {
        answers: [
          { questionId: 'hq-weight', value: 80 },
          { questionId: 'hq-blood', optionId: 'hq-blood-opt-1' },
        ],
      },
    });
    const weight = saved.sections[0].questions.find((q: { id: string }) => q.id === 'hq-weight');
    expect(weight.answer.value).toBe(80);
    const blood = saved.sections[0].questions.find((q: { id: string }) => q.id === 'hq-blood');
    expect(blood.answer.optionLabel).toBe('A+');
  });
});
