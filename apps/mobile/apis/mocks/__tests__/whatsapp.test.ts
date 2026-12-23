import routes from '../handlers/whatsapp';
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

describe('whatsapp mocks', () => {
  it('serves and edits the automation', async () => {
    const automation = await call('GET', '/whatsapp/automation');
    expect(automation.hasWebNumber).toBe(true);
    expect(automation.hasOfficialNumber).toBe(true);
    expect(automation.placeholders.length).toBeGreaterThan(0);
    expect(automation.templates).toHaveLength(4);
    const approved = await call('GET', '/whatsapp/templates/approved');
    expect(approved.length).toBeGreaterThanOrEqual(4);

    const saved = await call('PUT', '/whatsapp/automation/OPERATION_FOLLOWUP', {
      body: { enabled: true, delayMinutes: 1440, bodyText: 'أهلًا {{patient_name}}' },
    });
    expect(saved.purpose).toBe('OPERATION_FOLLOWUP');
    expect((await call('GET', '/whatsapp/automation')).templates).toHaveLength(5);
    expect((await call('DELETE', '/whatsapp/automation/OPERATION_FOLLOWUP')).success).toBe(true);
    expect((await call('GET', '/whatsapp/automation')).templates).toHaveLength(4);
  });

  it('creates a number and connects it after a few polls', async () => {
    const numbers = await call('GET', '/whatsapp/numbers');
    expect(numbers).toHaveLength(3);
    const created = await call('POST', '/whatsapp/numbers', { body: { branchId: 'br-1' } });
    expect(created.status).toBe('PENDING');
    const first = await call('GET', `/whatsapp/numbers/${created.id}/connection`);
    expect(first.status).toBe('PENDING');
    expect(first.qrCode).toMatch(/^data:image\/png;base64,/);
    const code = await call('POST', `/whatsapp/numbers/${created.id}/pairing-code`, {
      body: { phone: '201012345678' },
    });
    expect(code.code).toHaveLength(8);
    let state = first;
    for (let i = 0; i < 6 && state.status !== 'CONNECTED'; i++) {
      state = await call('GET', `/whatsapp/numbers/${created.id}/connection`);
    }
    expect(state.status).toBe('CONNECTED');
    expect(state.phone).toBeTruthy();

    expect((await call('PATCH', `/whatsapp/numbers/${created.id}/primary`)).isPrimary).toBe(true);
    expect((await call('POST', `/whatsapp/numbers/${created.id}/unlink`)).status).toBe('UNLINKED');
    expect((await call('POST', `/whatsapp/numbers/${created.id}/link`)).status).toBe('PENDING');
    expect((await call('DELETE', `/whatsapp/numbers/${created.id}`)).success).toBe(true);
    expect(await call('GET', '/whatsapp/numbers')).toHaveLength(3);
  });

  it('advances, stops, resumes and completes a history sync', async () => {
    const first = await call('GET', '/whatsapp/numbers/wa-2/history-sync');
    expect(first.status).toBe('RUNNING');
    const second = await call('GET', '/whatsapp/numbers/wa-2/history-sync');
    expect(second.nextIndex).toBeGreaterThan(first.nextIndex);
    expect((await call('POST', '/whatsapp/numbers/wa-2/history-sync/stop')).status).toBe('STOPPED');
    expect((await call('POST', '/whatsapp/numbers/wa-2/history-sync/resume')).status).toBe(
      'RUNNING'
    );
    let sync = second;
    for (let i = 0; i < 20 && sync.status === 'RUNNING'; i++) {
      sync = await call('GET', '/whatsapp/numbers/wa-2/history-sync');
    }
    expect(sync.status).toBe('COMPLETED');
    const restarted = await call('POST', '/whatsapp/numbers/wa-2/history-sync/start');
    expect(restarted).toMatchObject({ status: 'RUNNING', nextIndex: 0 });
    expect(await call('GET', '/whatsapp/numbers/wa-1/history-sync')).toBeNull();
  });

  it('links and unlinks my WhatsApp', async () => {
    const initial = await call('GET', '/me/whatsapp');
    expect(initial.phone).toBeNull();
    const withCode = await call('POST', '/me/whatsapp/link-code');
    expect(withCode.linkCode).toBeTruthy();
    expect(withCode.clinicNumber).toBe('201001234567');
    expect(new Date(withCode.linkCodeExpiresAt).getTime()).toBeGreaterThan(Date.now() + 9 * 60000);
    let link = withCode;
    for (let i = 0; i < 3; i++) link = await call('GET', '/me/whatsapp');
    expect(link.phone).toBeTruthy();
    expect(link.verifiedAt).toBeTruthy();
    expect((await call('DELETE', '/me/whatsapp')).success).toBe(true);
    expect((await call('GET', '/me/whatsapp')).phone).toBeNull();
  });
});
