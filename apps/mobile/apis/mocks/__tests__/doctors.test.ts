import {
  AvailabilityRule,
  DoctorDayQueue,
  DoctorDetail,
  ScheduleDayDetail,
  ScheduleDaySummary,
} from '@/apis/services/doctors/types';
import { PaginatedResponse } from '@/apis/@types/general';
import routes from '../handlers/doctors';
import { createRouter } from '../router';
import { day } from '../utils';

const resolve = createRouter(routes);
const call = async (
  method: string,
  url: string,
  extra: { params?: object; body?: unknown } = {}
) => {
  const { route, request } = resolve({ url, method, ...extra });
  if (!route) throw new Error(`no route ${method} ${url}`);
  return route.handler(request);
};

const today = day(0);

describe('doctors mock routes', () => {
  it('lists, filters and reads doctors', async () => {
    const all = (await call('GET', '/doctors', {
      params: { page: 1 },
    })) as PaginatedResponse<unknown>;
    expect(all.results.length).toBe(6);
    const active = (await call('GET', '/doctors', {
      params: { isActive: true },
    })) as PaginatedResponse<unknown>;
    expect(active.results.length).toBe(5);
    const byBranch = (await call('GET', '/doctors', {
      params: { branchId: 'br-3' },
    })) as PaginatedResponse<unknown>;
    expect(byBranch.results.length).toBe(2);
    const detail = (await call('GET', '/doctors/doc-1')) as DoctorDetail;
    expect(detail.fullName).toBeTruthy();
    expect(detail.profileId).toBe('u-doctor');
    expect(detail.appointmentsCount).toBeGreaterThan(0);
  });

  it('creates, updates, toggles and deletes a doctor', async () => {
    const body = {
      fullName: 'د. علا مصطفى',
      title: null,
      sex: 'FEMALE',
      specialtyId: 'sp-2',
      yearsOfExperience: 3,
      requiresAdvanceBooking: false,
      acceptsChildren: true,
      qualifications: null,
      expertiseAreas: null,
      bio: null,
      branchIds: ['br-1'],
    };
    const created = (await call('POST', '/doctors', { body })) as DoctorDetail;
    expect(created.title).toBeNull();
    expect(created.specialty?.id).toBe('sp-2');
    const updated = (await call('PATCH', `/doctors/${created.id}`, {
      body: { ...body, fullName: 'د. علا مصطفى كامل' },
    })) as DoctorDetail;
    expect(updated.fullName).toBe('د. علا مصطفى كامل');
    const toggled = (await call('PATCH', `/doctors/${created.id}/status`, {
      body: { isActive: false },
    })) as DoctorDetail;
    expect(toggled.isActive).toBe(false);
    await call('DELETE', `/doctors/${created.id}`);
    await expect(call('GET', `/doctors/${created.id}`)).rejects.toBeDefined();
  });

  it('returns doctor appointments with filters', async () => {
    const list = (await call('GET', '/doctors/doc-1/appointments', {
      params: { page: 1 },
    })) as PaginatedResponse<{ status: string }>;
    expect(list.results.length).toBeGreaterThan(0);
    const completed = (await call('GET', '/doctors/doc-1/appointments', {
      params: { status: 'COMPLETED' },
    })) as PaginatedResponse<{ status: string }>;
    expect(completed.results.every((a) => a.status === 'COMPLETED')).toBe(true);
  });

  it('reads and replaces doctor services', async () => {
    const services = (await call('GET', '/doctors/doc-1/services')) as unknown[];
    expect(services.length).toBeGreaterThan(0);
    const updated = (await call('PUT', '/doctors/doc-3/services', {
      body: { services: [{ serviceId: 'svc-1', price: '350', durationMin: 25 }] },
    })) as { serviceId: string; price: string | null }[];
    expect(updated).toEqual([expect.objectContaining({ serviceId: 'svc-1', price: '350' })]);
  });

  it('manages availability rules', async () => {
    for (const id of ['doc-1', 'doc-2', 'doc-3', 'doc-4', 'doc-5', 'doc-6']) {
      const rules = (await call('GET', `/doctors/${id}/availability-rules`)) as AvailabilityRule[];
      expect(rules.length).toBeGreaterThanOrEqual(2);
    }
    const created = (await call('POST', '/doctors/doc-3/availability-rules', {
      body: {
        branchId: 'br-2',
        dayOfWeek: 'SAT',
        startTime: '10:00',
        endTime: '12:00',
        mode: 'SLOT_BASED',
        slotDurationMin: 30,
        estimatedDurationMin: null,
        capType: 'NONE',
        dailyCap: null,
        dailyCapMinutes: null,
        referralOnly: false,
        note: null,
        serviceIds: [],
      },
    })) as AvailabilityRule;
    expect(created.branchName).toBeTruthy();
    const paused = (await call('PATCH', `/availability-rules/${created.id}`, {
      body: { isActive: false },
    })) as AvailabilityRule;
    expect(paused.isActive).toBe(false);
    const generated = (await call('POST', `/availability-rules/${created.id}/generate`, {
      body: { days: 30 },
    })) as { created: number; generatedUntil: string };
    expect(generated.created).toBeGreaterThan(0);
    await call('DELETE', `/availability-rules/${created.id}`);
  });

  it('builds schedule days and day details, and toggles a slot', async () => {
    const to = day(29);
    for (const id of ['doc-1', 'doc-4', 'doc-6']) {
      const days = (await call('GET', `/doctors/${id}/schedule/days`, {
        params: { from: today, to },
      })) as ScheduleDaySummary[];
      expect(days).toHaveLength(30);
      expect(days.some((d) => d.mode !== null && d.booked > 0)).toBe(true);
    }
    const slotDays = (await call('GET', '/doctors/doc-2/schedule/days', {
      params: { from: today, to },
    })) as ScheduleDaySummary[];
    const slotDay = slotDays.find((d) => d.mode === 'SLOT_BASED')!;
    const detail = (await call(
      'GET',
      `/doctors/doc-2/schedule/days/${slotDay.date}`
    )) as ScheduleDayDetail;
    expect(detail.slots.length).toBeGreaterThan(0);
    const free = detail.slots.find((s) => !s.appointment && !s.isBlocked)!;
    await call('PATCH', `/slots/${free.id}`, { body: { isBlocked: true } });
    const after = (await call(
      'GET',
      `/doctors/doc-2/schedule/days/${slotDay.date}`
    )) as ScheduleDayDetail;
    expect(after.slots.find((s) => s.id === free.id)?.isBlocked).toBe(true);

    const docSixDays = (await call('GET', '/doctors/doc-6/schedule/days', {
      params: { from: today, to },
    })) as ScheduleDaySummary[];
    const dayOnly = docSixDays.find((d) => d.mode === 'DAY_ONLY')!;
    const dayOnlyDetail = (await call(
      'GET',
      `/doctors/doc-6/schedule/days/${dayOnly.date}`
    )) as ScheduleDayDetail;
    expect(dayOnlyDetail.bookings.length).toBeGreaterThan(0);
    const untimed = dayOnlyDetail.bookings.find((b) => !b.startTime)!;
    await call('PATCH', `/appointments/${untimed.appointmentId}/time`, {
      body: { startTime: '13:00' },
    });
    const timed = (await call(
      'GET',
      `/doctors/doc-6/schedule/days/${dayOnly.date}`
    )) as ScheduleDayDetail;
    expect(timed.bookings.find((b) => b.appointmentId === untimed.appointmentId)?.startTime).toBe(
      '13:00'
    );
  });

  it('runs the queue', async () => {
    const queue = (await call('GET', '/doctors/doc-4/queue', {
      params: { date: today },
    })) as DoctorDayQueue;
    expect(queue.mode).toBe('ORDER_BASED');
    expect(queue.bookings.length).toBeGreaterThanOrEqual(8);
    expect(queue.currentOrder).toBe(4);
    expect(queue.trackCurrentOrder).toBe(true);
    const arrival = (await call('GET', '/doctors/doc-1/queue', {
      params: { date: today },
    })) as DoctorDayQueue;
    expect(arrival.mode).toBe('ARRIVAL_BASED');
    expect(await call('GET', '/doctors/doc-2/queue', { params: { date: today } })).toBeNull();

    const next = (await call('POST', '/doctors/doc-4/queue/next', {
      body: { date: today, completeCurrent: true },
    })) as DoctorDayQueue;
    expect(next.currentOrder).toBeGreaterThan(4);
    const waiting = next.bookings.find((b) => !b.arrivedAt)!;
    const checkedIn = (await call('POST', '/doctors/doc-4/queue/check-in', {
      body: { date: today, appointmentId: waiting.appointmentId },
    })) as DoctorDayQueue;
    expect(
      checkedIn.bookings.find((b) => b.appointmentId === waiting.appointmentId)?.arrivalOrder
    ).toBeTruthy();
    const skipped = (await call('POST', '/doctors/doc-4/queue/skip', {
      body: { date: today, appointmentId: waiting.appointmentId },
    })) as DoctorDayQueue;
    expect(
      skipped.bookings.find((b) => b.appointmentId === waiting.appointmentId)?.skippedAt
    ).toBeTruthy();
    const recalled = (await call('POST', '/doctors/doc-4/queue/recall', {
      body: { date: today, appointmentId: waiting.appointmentId },
    })) as DoctorDayQueue;
    expect(recalled.currentOrder).toBe(waiting.orderNumber);
    const settings = (await call('PATCH', '/doctors/doc-4/queue/settings', {
      body: { date: today, trackCurrentOrder: false },
    })) as DoctorDayQueue;
    expect(settings.trackCurrentOrder).toBe(false);

    const future = (await call('GET', '/doctors/doc-4/schedule/days', {
      params: { from: day(1), to: day(14) },
    })) as ScheduleDaySummary[];
    const queueDay = future.find((d) => d.mode === 'ORDER_BASED')!;
    const started = (await call('POST', '/doctors/doc-4/queue/start', {
      body: { date: queueDay.date },
    })) as DoctorDayQueue;
    expect(started.currentOrder).toBe(1);
  });
});
