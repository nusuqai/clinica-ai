import dayjs from 'dayjs';
import routes from '../handlers/appointments';
import { createRouter } from '../router';
import { APPOINTMENTS, USERS } from '../seed';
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

const today = dayjs().format('YYYY-MM-DD');

describe('appointments mocks', () => {
  beforeEach(() => setMockUser(USERS.admin));

  it('lists, filters and counts', async () => {
    const pending = await call('GET', '/appointments', { params: { status: 'PENDING', page: 1 } });
    expect(pending.results.length).toBeGreaterThan(0);
    expect(pending.results.every((a: { status: string }) => a.status === 'PENDING')).toBe(true);
    const counts = await call('GET', '/appointments/counts', { params: {} });
    expect(counts.total).toBe(APPOINTMENTS.length);
    const byDate = await call('GET', '/appointments', { params: { date: today } });
    expect(byDate.results.every((a: { bookingDate: string }) => a.bookingDate === today)).toBe(
      true
    );
    const patient = await call('GET', '/patients/pt-1/appointments', { params: { limit: 5 } });
    expect(patient.length).toBeGreaterThan(0);
  });

  it('scopes the doctor shell', async () => {
    setMockUser(USERS.doctor);
    const list = await call('GET', '/appointments', { params: { page_size: 100 } });
    expect(list.results.every((a: { doctor: { id: string } }) => a.doctor.id === 'doc-1')).toBe(
      true
    );
  });

  it('returns a detail for every seed appointment', async () => {
    const modes = new Set<string>();
    for (const a of [...APPOINTMENTS]) {
      const detail = await call('GET', `/appointments/${a.id}`);
      expect(detail.items.length).toBeGreaterThan(0);
      expect(detail.patient.id).toBe(a.patientId);
      modes.add(detail.mode);
    }
    expect(modes.has('SLOT_BASED') && modes.has('ORDER_BASED') && modes.has('DAY_ONLY')).toBe(true);
  });

  it('serves availability', async () => {
    const days = await call('GET', '/appointments/availability/days', {
      params: { doctorId: 'doc-1', from: today, to: dayjs().add(30, 'day').format('YYYY-MM-DD') },
    });
    expect(days.length).toBeGreaterThan(15);
    const slot = await call('GET', '/appointments/availability', {
      params: { doctorId: 'doc-1', date: days[1].date },
    });
    expect(slot.date).toBe(days[1].date);
    const queue = await call('GET', '/appointments/availability', {
      params: { doctorId: 'doc-4', date: days[2].date },
    });
    expect(queue.mode).toBe('ORDER_BASED');
    const dayOnly = await call('GET', '/appointments/availability', {
      params: { doctorId: 'doc-6', date: days[2].date },
    });
    expect(dayOnly.mode).toBe('DAY_ONLY');
  });

  it('creates and edits an appointment', async () => {
    const created = await call('POST', '/appointments', {
      body: {
        patientId: 'pt-3',
        doctorId: 'doc-1',
        date: today,
        slotId: `slot-doc-1-${today}-17:30`,
        items: [{ serviceId: 'svc-1' }],
      },
    });
    expect(created.slot.startTime).toBe('17:30');
    const id = created.id;
    expect(
      (
        await call('PATCH', `/appointments/${id}/status`, {
          body: { status: 'CANCELLED', cancellationReason: 'سفر' },
        })
      ).cancellationReason
    ).toBe('سفر');
    expect(
      (await call('PATCH', `/appointments/${id}/doctor-notes`, { body: { doctorNotes: 'ملاحظة' } }))
        .doctorNotes
    ).toBe('ملاحظة');
    expect(
      (
        await call('PATCH', `/appointments/${id}/scheduled-time`, {
          body: { scheduledTime: '18:00' },
        })
      ).scheduledTime
    ).toBe('18:00');
    const moved = await call('POST', `/appointments/${id}/move`, {
      body: { date: dayjs().add(2, 'day').format('YYYY-MM-DD') },
    });
    expect(moved.bookingDate).not.toBe(today);
    const priced = await call('PATCH', `/appointments/${id}/items/${created.items[0].id}/price`, {
      body: { unitPrice: 450 },
    });
    expect(priced.items[0].unitPrice).toBe('450');
    const att = await call('POST', `/appointments/${id}/attachments`, {
      body: { file: { uri: 'file://x.jpg', name: 'x.jpg', type: 'image/jpeg' } },
    });
    expect(att.kind).toBe('image');
    expect(
      (
        await call('PATCH', `/appointments/${id}/attachments/${att.id}`, {
          body: { fileName: 'y.jpg' },
        })
      ).fileName
    ).toBe('y.jpg');
    await call('DELETE', `/appointments/${id}/attachments/${att.id}`);
    expect((await call('GET', `/appointments/${id}`)).attachments).toHaveLength(0);
  });

  it('drafts and completes a visit', async () => {
    // Find an open visit whose patient holds a package covering one of its services.
    let id = '';
    let draft: {
      lines: { itemId: string; package: unknown }[];
      unpaidPackages: { id: string }[];
    } | null = null;
    for (const a of APPOINTMENTS.filter(
      (x) => x.status === 'PENDING' || x.status === 'CONFIRMED'
    )) {
      const candidate = await call('GET', `/appointments/${a.id}/completion`);
      if (candidate.lines.some((l: { package: unknown }) => l.package)) {
        id = a.id;
        draft = candidate;
        break;
      }
    }
    if (!draft) throw new Error('no visit with a package line');
    expect(draft.lines.length).toBeGreaterThan(0);
    const result = await call('POST', `/appointments/${id}/complete`, {
      body: {
        lines: draft.lines.map((l: { itemId: string }) => ({ itemId: l.itemId })),
        add: [],
        confirmPaymentFor: draft.unpaidPackages.map((p: { id: string }) => p.id),
      },
    });
    expect(result.appointment.status).toBe('COMPLETED');
  });
});
