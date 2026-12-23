import routes from '../handlers/operations';
import { createRouter } from '../router';
import { setMockUser } from '../session';
import { USERS } from '../seed';
import { day } from '../utils';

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

describe('operations mocks', () => {
  afterEach(() => setMockUser(null));

  it('lists cases per filter, consistent with counts', async () => {
    const counts = await call('GET', '/operations/counts');
    for (const filter of [
      'OPEN',
      'ALL',
      'REQUESTED',
      'PREPARING',
      'SCHEDULED',
      'DONE',
      'CLOSED',
      'CANCELLED',
    ]) {
      expect(counts[filter]).toBeGreaterThan(0);
      const page = await call('GET', '/operations', { params: { filter, page: 1 } });
      expect(page.count).toBe(counts[filter]);
    }
    expect(counts.ALL).toBeGreaterThanOrEqual(14);
    const search = await call('GET', '/operations', { params: { filter: 'ALL', search: 'زراعة' } });
    expect(search.results.every((o: { name: string }) => o.name.includes('زراعة'))).toBe(true);
  });

  it('scopes the doctor shell to their own cases', async () => {
    setMockUser(USERS.doctor);
    const upcoming = await call('GET', '/operations', { params: { timeframe: 'UPCOMING' } });
    const past = await call('GET', '/operations', { params: { timeframe: 'PAST' } });
    expect(upcoming.results.length).toBeGreaterThan(0);
    expect(past.results.length).toBeGreaterThan(0);
    for (const op of [...upcoming.results, ...past.results]) expect(op.doctorId).toBe('doc-1');
  });

  it('returns a detail, patient cases, conflicts and previews', async () => {
    const op = await call('GET', '/operations/op-1');
    expect(op.source).toBe('PATIENT_AI');
    expect(op.conversationId).toBe('conv-2');
    expect((await call('GET', '/patients/pt-2/operations')).length).toBeGreaterThan(0);
    const args = { scheduledDate: day(2), startTime: '12:00', durationMin: 60 };
    expect(await call('GET', '/operations/op-5/conflicts', { params: args })).toHaveLength(1);
    expect(await call('GET', '/operations/op-4/conflicts', { params: args })).toHaveLength(0);
    for (const kind of ['DETAILS', 'PREOP', 'POSTOP', 'CUSTOM'])
      expect(
        (await call('GET', '/operations/op-7/messages/preview', { params: { kind } })).text
      ).toBeTruthy();
  });

  it('applies mutations in memory', async () => {
    const created = await call('POST', '/operations', {
      body: { patientId: 'pt-6', serviceId: 'svc-14', doctorId: 'doc-5', branchId: 'br-3' },
    });
    expect(created.name).toBe('شفط الدهون');
    const id = created.id;
    expect(
      (
        await call('PATCH', `/operations/${id}`, {
          body: { anesthesia: 'تخدير كلي', coordinatorId: 'mem-4' },
        })
      ).coordinatorName
    ).toBe('سمر جلال');
    expect(
      (await call('POST', `/operations/${id}/status`, { body: { status: 'PREPARING' } })).status
    ).toBe('PREPARING');
    const scheduled = await call('POST', `/operations/${id}/schedule`, {
      body: { scheduledDate: day(5), startTime: '10:00', durationMin: 120 },
    });
    expect(scheduled.status).toBe('SCHEDULED');
    expect(
      (await call('POST', `/operations/${id}/messages`, { body: { kind: 'DETAILS', text: 'x' } }))
        .success
    ).toBe(true);
    const withItems = await call('POST', `/operations/${id}/checklist`, {
      body: { labels: ['تحاليل', 'أشعة'] },
    });
    const itemId = withItems.checklist[0].id;
    expect(
      (await call('PATCH', `/operations/${id}/checklist/${itemId}`, { body: { isDone: true } }))
        .checklist[0].doneAt
    ).toBeTruthy();
    expect((await call('DELETE', `/operations/${id}/checklist/${itemId}`)).checklist).toHaveLength(
      1
    );
    expect(
      (
        await call('POST', `/operations/${id}/payments`, {
          body: { amount: '5000', method: 'CARD' },
        })
      ).paidTotal
    ).toBe('5000');
    const uploaded = await call('POST', `/operations/${id}/attachments`, {
      body: { file: { uri: 'file://a.jpg', name: 'a.jpg', type: 'image/jpeg' } },
    });
    expect(uploaded.attachments[0].kind).toBe('image');
    await call('DELETE', `/operations/${id}/attachments/${uploaded.attachments[0].id}`);
    expect((await call('GET', `/operations/${id}`)).attachments).toHaveLength(0);
    expect(
      (
        await call('POST', `/operations/${id}/status`, {
          body: { status: 'CANCELLED', reason: 'سفر' },
        })
      ).cancelReason
    ).toBe('سفر');
  });
});
