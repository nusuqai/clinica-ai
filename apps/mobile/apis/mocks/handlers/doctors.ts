/** Dummy-data routes for the doctors feature. TEMPORARY — see apis/mocks/router.ts. */
import dayjs from 'dayjs';
import { AppointmentStatus, DAYS_OF_WEEK } from '@/apis/@types/common';
import { PaginatedResponse } from '@/apis/@types/general';
import {
  AdvanceQueueArgs,
  AvailabilityRule,
  AvailabilityRuleBody,
  DayBooking,
  DoctorAppointment,
  DoctorBody,
  DoctorDayQueue,
  DoctorDetail,
  DoctorListItem,
  DoctorService,
  GenerateSlotsBody,
  GenerateSlotsResponse,
  QueueBooking,
  QueueBookingArgs,
  ScheduleDayDetail,
  ScheduleDaySummary,
  SetBookingTimeBody,
  Slot,
  UpdateDoctorServicesBody,
  UpdateQueueSettingsArgs,
} from '@/apis/services/doctors/types';
import {
  DOCTOR_EXTRAS,
  DoctorProfile,
  RULES,
  SERVICE_OVERRIDES,
  branchName,
  doctorProfileId,
  weekdayOf,
} from '../data/doctors';
import { MockRoute, mockError } from '../router';
import {
  APPOINTMENTS,
  DOCTORS,
  SERVICES,
  SeedAppointment,
  SeedDoctor,
  appointmentsOfDoctor,
  findPatient,
  specialtyName,
} from '../seed';
import { day, matchesSearch, newId, ok, paginate, readBody } from '../utils';

const DATE = 'YYYY-MM-DD';
const DONE: AppointmentStatus[] = ['COMPLETED', 'CANCELLED', 'NO_SHOW'];
const QUEUE_MODES = ['ORDER_BASED', 'ARRIVAL_BASED'];

/** Block toggles made through `PATCH /slots/:id`. */
const blockedOverrides = new Map<string, boolean>();
/** Times set through `PATCH /appointments/:id/time`. */
const bookingTimes = new Map<string, string>();
/** Generated day-only bookings and queues, keyed by `doctorId|date`. */
const dayOnlyStore = new Map<string, DayBooking[]>();
const queueStore = new Map<string, DoctorDayQueue>();

const toDate = (value: unknown) => dayjs(String(value ?? day())).format(DATE);
const toMin = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + (m || 0);
};
const fromMin = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
/** Small stable hash so generated days look varied but never change between refetches. */
const hash = (text: string) =>
  [...text].reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 9973, 7);

/* ------------------------------------------------------------------ */
/* Doctors                                                             */
/* ------------------------------------------------------------------ */

const getDoctor = (id: string) => {
  const doctor = DOCTORS.find((d) => d.id === id);
  if (!doctor) throw mockError(404, 'الطبيب غير موجود');
  return doctor;
};

/** Profile value: the editable extra when set (even to null), else the seed's. */
function profile<K extends keyof DoctorProfile>(
  doctorId: string,
  key: K,
  fallback: DoctorProfile[K]
): DoctorProfile[K] {
  const extras = DOCTOR_EXTRAS[doctorId] ?? {};
  return key in extras ? (extras[key] as DoctorProfile[K]) : fallback;
}

const specialtyOf = (doctor: SeedDoctor) => {
  const id = profile(doctor.id, 'specialtyId', doctor.specialtyId);
  const name = specialtyName(id);
  return id && name ? { id, name } : null;
};

const toListItem = (doctor: SeedDoctor): DoctorListItem => ({
  id: doctor.id,
  fullName: doctor.fullName,
  phone: profile(doctor.id, 'phone', doctor.phone),
  avatarUrl: profile(doctor.id, 'avatarUrl', null),
  title: profile(doctor.id, 'title', doctor.title),
  specialty: specialtyOf(doctor),
  isActive: doctor.isActive,
  appointmentsCount: appointmentsOfDoctor(doctor.id).length,
});

const toDetail = (doctor: SeedDoctor): DoctorDetail => ({
  ...toListItem(doctor),
  profileId: doctorProfileId(doctor.id),
  sex: profile(doctor.id, 'sex', doctor.sex),
  specialtyId: profile(doctor.id, 'specialtyId', doctor.specialtyId),
  qualifications: profile(doctor.id, 'qualifications', null),
  expertiseAreas: profile(doctor.id, 'expertiseAreas', null),
  bio: profile(doctor.id, 'bio', doctor.bio),
  yearsOfExperience: profile(doctor.id, 'yearsOfExperience', doctor.yearsOfExperience),
  requiresAdvanceBooking: profile(doctor.id, 'requiresAdvanceBooking', false),
  acceptsChildren: profile(doctor.id, 'acceptsChildren', true),
  branchIds: doctor.branchIds,
});

/** Writes a form body onto the seed doctor (non-null fallbacks) and its nullable extras. */
const applyBody = (doctor: SeedDoctor, body: Partial<DoctorBody>) => {
  const extras = (DOCTOR_EXTRAS[doctor.id] ??= {});
  if (body.fullName !== undefined) doctor.fullName = body.fullName;
  if (body.branchIds !== undefined) doctor.branchIds = body.branchIds;
  if (body.title !== undefined) {
    extras.title = body.title;
    doctor.title = body.title ?? doctor.title;
  }
  if (body.sex !== undefined) {
    extras.sex = body.sex;
    doctor.sex = body.sex ?? doctor.sex;
  }
  if (body.specialtyId !== undefined) {
    extras.specialtyId = body.specialtyId;
    doctor.specialtyId = body.specialtyId ?? '';
  }
  if (body.yearsOfExperience !== undefined) {
    extras.yearsOfExperience = body.yearsOfExperience;
    doctor.yearsOfExperience = body.yearsOfExperience ?? 0;
  }
  if (body.bio !== undefined) {
    extras.bio = body.bio;
    doctor.bio = body.bio ?? '';
  }
  if (body.qualifications !== undefined) extras.qualifications = body.qualifications;
  if (body.expertiseAreas !== undefined) extras.expertiseAreas = body.expertiseAreas;
  if (body.requiresAdvanceBooking !== undefined)
    extras.requiresAdvanceBooking = body.requiresAdvanceBooking;
  if (body.acceptsChildren !== undefined) extras.acceptsChildren = body.acceptsChildren;
};

const patientNameOf = (a: SeedAppointment) => findPatient(a.patientId).fullName;

const toDoctorAppointment = (a: SeedAppointment): DoctorAppointment => ({
  id: a.id,
  patientName: patientNameOf(a),
  date: a.date,
  startTime: bookingTimes.get(a.id) ?? a.startTime,
  endTime: a.endTime,
  status: a.status,
  notes: a.patientNotes,
});

/* ------------------------------------------------------------------ */
/* Doctor services                                                     */
/* ------------------------------------------------------------------ */

const doctorServices = (doctorId: string): DoctorService[] =>
  SERVICES.filter((s) => s.doctorIds.includes(doctorId)).map((s) => {
    const override = SERVICE_OVERRIDES[doctorId]?.[s.id];
    return {
      serviceId: s.id,
      serviceName: s.name,
      price: override?.price ?? null,
      durationMin: override?.durationMin ?? null,
    };
  });

/* ------------------------------------------------------------------ */
/* Availability rules                                                  */
/* ------------------------------------------------------------------ */

const getRule = (id: string) => {
  const rule = RULES.find((r) => r.id === id);
  if (!rule) throw mockError(404, 'القاعدة غير موجودة');
  return rule;
};

const rulesOf = (doctorId: string) =>
  RULES.filter((r) => r.doctorId === doctorId).sort(
    (a, b) =>
      DAYS_OF_WEEK.indexOf(a.dayOfWeek) - DAYS_OF_WEEK.indexOf(b.dayOfWeek) ||
      a.startTime.localeCompare(b.startTime)
  );

/** The active, generated rule covering `date`, if the doctor works that day. */
const ruleFor = (doctorId: string, date: string) =>
  RULES.find(
    (r) =>
      r.doctorId === doctorId &&
      r.isActive &&
      r.dayOfWeek === weekdayOf(date) &&
      !!r.generatedUntil &&
      date <= toDate(r.generatedUntil)
  );

const slotLength = (rule: AvailabilityRule) =>
  rule.slotDurationMin || rule.estimatedDurationMin || 30;

/** Bookable units per day: slots, or the queue / day cap. */
const capacityOf = (rule: AvailabilityRule) => {
  const minutes = toMin(rule.endTime) - toMin(rule.startTime);
  if (rule.mode === 'SLOT_BASED') return Math.max(0, Math.floor(minutes / slotLength(rule)));
  if (rule.capType === 'PATIENTS' && rule.dailyCap) return rule.dailyCap;
  const per = rule.estimatedDurationMin || slotLength(rule);
  if (rule.capType === 'MINUTES' && rule.dailyCapMinutes)
    return Math.floor(rule.dailyCapMinutes / per);
  return Math.max(0, Math.floor(minutes / per));
};

const toRule = (
  doctorId: string,
  body: Partial<AvailabilityRuleBody>,
  base?: AvailabilityRule
): AvailabilityRule => {
  const merged = { ...base, ...body };
  const branchId = merged.branchId ?? null;
  const mode = merged.mode ?? 'SLOT_BASED';
  return {
    id: base?.id ?? newId('rule'),
    doctorId,
    branchId,
    branchName: branchName(branchId),
    dayOfWeek: merged.dayOfWeek ?? 'SAT',
    startTime: merged.startTime ?? '10:00',
    endTime: merged.endTime ?? '16:00',
    slotDurationMin: merged.slotDurationMin ?? merged.estimatedDurationMin ?? 30,
    mode,
    estimatedDurationMin: mode === 'SLOT_BASED' ? null : (merged.estimatedDurationMin ?? null),
    capType: merged.capType ?? 'NONE',
    dailyCap: merged.dailyCap ?? null,
    dailyCapMinutes: merged.dailyCapMinutes ?? null,
    isActive: base?.isActive ?? true,
    referralOnly: merged.referralOnly ?? false,
    note: merged.note ?? null,
    generatedUntil: base?.generatedUntil ?? day(30),
    serviceIds: merged.serviceIds ?? [],
  };
};

/** Generated queues / day bookings are rebuilt from the rules after a rule change. */
const resetGenerated = () => {
  queueStore.clear();
  dayOnlyStore.clear();
};

/* ------------------------------------------------------------------ */
/* Schedule: slots, day-only bookings                                  */
/* ------------------------------------------------------------------ */

const buildSlots = (rule: AvailabilityRule, date: string): Slot[] => {
  const step = slotLength(rule);
  const start = toMin(rule.startTime);
  const seed = hash(`${rule.doctorId}${date}`);
  const doctorAppointments = appointmentsOfDoctor(rule.doctorId);
  const sameDay = doctorAppointments.filter((a) => a.date === date && a.status !== 'CANCELLED');
  const pool = doctorAppointments.filter((a) => a.date !== date);

  const slots: Slot[] = Array.from({ length: capacityOf(rule) }, (_, index) => {
    const startTime = fromMin(start + index * step);
    return {
      id: `slot-${rule.doctorId}-${date}-${startTime.replace(':', '')}`,
      date,
      startTime,
      endTime: fromMin(start + (index + 1) * step),
      isBlocked: false,
      referralOnly: rule.referralOnly,
      appointment: null,
    };
  });

  // Real bookings of that day first: their own time, else the next free slot.
  sameDay.forEach((a) => {
    const slot =
      slots.find((s) => !s.appointment && s.startTime === a.startTime) ??
      slots.find((s) => !s.appointment && s.startTime >= a.startTime) ??
      slots.find((s) => !s.appointment);
    if (slot) slot.appointment = { id: a.id, patientName: patientNameOf(a), status: a.status };
  });

  slots.forEach((slot, index) => {
    if (!slot.appointment && pool.length && (seed + index * 3) % 5 === 0) {
      const a = pool[(seed + index) % pool.length];
      slot.appointment = {
        id: a.id,
        patientName: patientNameOf(a),
        status: index % 2 ? 'PENDING' : 'CONFIRMED',
      };
    }
    const defaultBlocked = !slot.appointment && (seed + index) % 7 === 3;
    slot.isBlocked = blockedOverrides.get(slot.id) ?? defaultBlocked;
  });
  return slots;
};

/** Patients (with a real appointment id) to fill a generated day, the doctor's own first. */
const bookingCandidates = (doctorId: string, date: string, count: number) => {
  const seen = new Set<string>();
  const offset = hash(`${doctorId}${date}`) % APPOINTMENTS.length;
  const rotated = [...APPOINTMENTS.slice(offset), ...APPOINTMENTS.slice(0, offset)];
  return [
    ...appointmentsOfDoctor(doctorId).filter((a) => a.date === date),
    ...rotated.filter((a) => a.status !== 'CANCELLED'),
  ]
    .filter((a) => {
      if (seen.has(a.patientId)) return false;
      seen.add(a.patientId);
      return true;
    })
    .slice(0, count);
};

const dayOnlyBookings = (rule: AvailabilityRule, date: string): DayBooking[] => {
  const key = `${rule.doctorId}|${date}`;
  const existing = dayOnlyStore.get(key);
  if (existing) return existing;
  const count = Math.min(3 + (hash(key) % 4), capacityOf(rule));
  const times = ['11:00', null, '12:30', null, '14:00', '15:15'];
  const bookings = bookingCandidates(rule.doctorId, date, count).map<DayBooking>((a, index) => ({
    appointmentId: a.id,
    patientName: patientNameOf(a),
    orderNumber: null,
    arrivalOrder: null,
    startTime: bookingTimes.get(a.id) ?? times[index % times.length],
    status: index % 3 === 1 ? 'PENDING' : 'CONFIRMED',
  }));
  dayOnlyStore.set(key, bookings);
  return bookings;
};

/* ------------------------------------------------------------------ */
/* Queue                                                               */
/* ------------------------------------------------------------------ */

const buildQueue = (rule: AvailabilityRule, date: string): DoctorDayQueue => {
  const isToday = date === day(0);
  const isArrival = rule.mode === 'ARRIVAL_BASED';
  const count = isToday ? (isArrival ? 9 : 11) : 3 + (hash(`${rule.doctorId}${date}`) % 5);
  const startAt = dayjs(`${date}T${rule.startTime}`);
  const candidates = bookingCandidates(rule.doctorId, date, Math.min(count, capacityOf(rule)));

  // Today: a session in progress. On ORDER_BASED days arrivals come slightly out of order.
  const arrivals: Record<number, number> = isToday
    ? isArrival
      ? { 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 }
      : { 0: 1, 1: 2, 2: 3, 3: 4, 5: 6, 6: 5 }
    : {};
  const currentIndex = 3;
  const skippedIndex = isToday ? 4 : -1;

  const bookings = candidates.map<QueueBooking>((a, index) => {
    const arrivalOrder = arrivals[index] ?? null;
    const status: AppointmentStatus =
      isToday && index < currentIndex ? 'COMPLETED' : index % 3 === 2 ? 'PENDING' : 'CONFIRMED';
    return {
      appointmentId: a.id,
      patientName: patientNameOf(a),
      orderNumber: isArrival ? null : index + 1,
      arrivalOrder,
      arrivedAt: arrivalOrder
        ? startAt
            .subtract(30, 'minute')
            .add(arrivalOrder * 9, 'minute')
            .toISOString()
        : null,
      skippedAt:
        index === skippedIndex ? startAt.add(currentIndex * 20, 'minute').toISOString() : null,
      status,
    };
  });

  const current = isToday ? bookings[currentIndex] : undefined;
  return {
    id: `queue-${rule.doctorId}-${date}`,
    date,
    mode: rule.mode,
    nextOrder: isArrival ? 1 : bookings.length + 1,
    nextArrival: Math.max(0, ...bookings.map((b) => b.arrivalOrder ?? 0)) + 1,
    currentOrder: current
      ? ((isArrival ? current.arrivalOrder : current.orderNumber) ?? null)
      : null,
    dailyCap: rule.capType === 'PATIENTS' ? rule.dailyCap : null,
    capType: rule.capType,
    trackCurrentOrder: isToday,
    bookings,
  };
};

/** The day's queue (created on first read), or null when the day is not a queue day. */
const queueOf = (doctorId: string, date: string) => {
  const key = `${doctorId}|${date}`;
  const existing = queueStore.get(key);
  if (existing) return existing;
  const rule = ruleFor(doctorId, date);
  if (!rule || !QUEUE_MODES.includes(rule.mode)) return null;
  const queue = buildQueue(rule, date);
  queueStore.set(key, queue);
  return queue;
};

const requireQueue = (doctorId: string, date: unknown) => {
  const queue = queueOf(doctorId, toDate(date));
  if (!queue) throw mockError(404, 'لا يوجد طابور لهذا اليوم');
  return queue;
};

const numberOf = (queue: DoctorDayQueue, booking: QueueBooking) =>
  queue.mode === 'ARRIVAL_BASED'
    ? booking.arrivalOrder
    : (booking.orderNumber ?? booking.arrivalOrder);

/** The first waiting booking after `after` (same rule as the queue panel's "next"). */
const nextWaiting = (queue: DoctorDayQueue, after = queue.currentOrder ?? 0) =>
  queue.bookings
    .filter((b) => {
      const number = numberOf(queue, b);
      return number !== null && number > after && !b.skippedAt && !DONE.includes(b.status);
    })
    .sort((a, b) => (numberOf(queue, a) ?? 0) - (numberOf(queue, b) ?? 0))[0];

const currentBooking = (queue: DoctorDayQueue) =>
  queue.currentOrder === null
    ? undefined
    : queue.bookings.find((b) => numberOf(queue, b) === queue.currentOrder);

const callBooking = (queue: DoctorDayQueue, booking: QueueBooking | undefined) => {
  if (!booking) return;
  queue.currentOrder = numberOf(queue, booking);
  if (booking.status === 'PENDING') booking.status = 'CONFIRMED';
};

const findQueueBooking = (queue: DoctorDayQueue, appointmentId: unknown) => {
  const booking = queue.bookings.find((b) => b.appointmentId === appointmentId);
  if (!booking) throw mockError(404, 'الحجز غير موجود في الطابور');
  return booking;
};

const toDayBooking = (booking: QueueBooking): DayBooking => ({
  appointmentId: booking.appointmentId,
  patientName: booking.patientName,
  orderNumber: booking.orderNumber,
  arrivalOrder: booking.arrivalOrder,
  startTime: null,
  status: booking.status,
});

/* ------------------------------------------------------------------ */
/* Schedule summaries                                                  */
/* ------------------------------------------------------------------ */

const daySummary = (doctorId: string, date: string): ScheduleDaySummary => {
  const rule = ruleFor(doctorId, date);
  if (!rule) return { date, mode: null, available: 0, booked: 0, blocked: 0 };
  if (rule.mode === 'SLOT_BASED') {
    const slots = buildSlots(rule, date);
    const booked = slots.filter((s) => !!s.appointment).length;
    const blocked = slots.filter((s) => s.isBlocked && !s.appointment).length;
    return { date, mode: rule.mode, available: slots.length - booked - blocked, booked, blocked };
  }
  const bookings =
    rule.mode === 'DAY_ONLY'
      ? dayOnlyBookings(rule, date)
      : (queueOf(doctorId, date)?.bookings ?? []);
  const booked = bookings.filter((b) => b.status !== 'CANCELLED').length;
  return {
    date,
    mode: rule.mode,
    available: Math.max(0, capacityOf(rule) - booked),
    booked,
    blocked: 0,
  };
};

const dayDetail = (doctorId: string, date: string): ScheduleDayDetail => {
  const rule = ruleFor(doctorId, date);
  if (!rule) return { date, mode: null, slots: [], bookings: [] };
  if (rule.mode === 'SLOT_BASED')
    return { date, mode: rule.mode, slots: buildSlots(rule, date), bookings: [] };
  if (rule.mode === 'DAY_ONLY')
    return { date, mode: rule.mode, slots: [], bookings: dayOnlyBookings(rule, date) };
  return {
    date,
    mode: rule.mode,
    slots: [],
    bookings: (queueOf(doctorId, date)?.bookings ?? []).map(toDayBooking),
  };
};

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

const routes: MockRoute[] = [
  /* ---------------------------- doctors ---------------------------- */
  {
    method: 'GET',
    path: '/doctors',
    handler: ({ query }): PaginatedResponse<DoctorListItem> => {
      const items = DOCTORS.filter(
        (d) =>
          matchesSearch(query.search, d.fullName, d.phone) &&
          (!query.specialtyId ||
            profile(d.id, 'specialtyId', d.specialtyId) === query.specialtyId) &&
          (!query.branchId || d.branchIds.includes(query.branchId)) &&
          (query.isActive === undefined || String(d.isActive) === query.isActive)
      ).map(toListItem);
      return paginate(items, query);
    },
  },
  {
    method: 'GET',
    path: '/doctors/:id',
    handler: ({ params }): DoctorDetail => toDetail(getDoctor(params.id)),
  },
  {
    method: 'POST',
    path: '/doctors',
    handler: ({ body }): DoctorDetail => {
      const data = readBody<DoctorBody>(body);
      const doctor: SeedDoctor = {
        id: newId('doc'),
        fullName: data.fullName ?? 'طبيب جديد',
        title: data.title ?? 'DOCTOR',
        sex: data.sex ?? 'MALE',
        specialtyId: data.specialtyId ?? '',
        phone: '',
        yearsOfExperience: data.yearsOfExperience ?? 0,
        branchIds: data.branchIds ?? [],
        isActive: true,
        bio: data.bio ?? '',
      };
      DOCTOR_EXTRAS[doctor.id] = { phone: null, avatarUrl: null };
      applyBody(doctor, data);
      DOCTORS.push(doctor);
      return toDetail(doctor);
    },
  },
  {
    method: 'PATCH',
    path: '/doctors/:id',
    handler: ({ params, body }): DoctorDetail => {
      const doctor = getDoctor(params.id);
      applyBody(doctor, readBody<DoctorBody>(body));
      return toDetail(doctor);
    },
  },
  {
    method: 'PATCH',
    path: '/doctors/:id/status',
    handler: ({ params, body }): DoctorDetail => {
      const doctor = getDoctor(params.id);
      doctor.isActive = !!readBody<{ isActive: boolean }>(body).isActive;
      return toDetail(doctor);
    },
  },
  {
    method: 'DELETE',
    path: '/doctors/:id',
    handler: ({ params }) => {
      DOCTORS.splice(DOCTORS.indexOf(getDoctor(params.id)), 1);
      return ok;
    },
  },

  /* -------------------------- appointments ------------------------- */
  {
    method: 'GET',
    path: '/doctors/:id/appointments',
    handler: ({ params, query }): PaginatedResponse<DoctorAppointment> => {
      const date = query.date ? toDate(query.date) : undefined;
      const items = appointmentsOfDoctor(params.id)
        .filter((a) => (!query.status || a.status === query.status) && (!date || a.date === date))
        .sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime))
        .map(toDoctorAppointment);
      return paginate(items, query);
    },
  },

  /* ---------------------------- services --------------------------- */
  {
    method: 'GET',
    path: '/doctors/:id/services',
    handler: ({ params }): DoctorService[] => doctorServices(params.id),
  },
  {
    method: 'PUT',
    path: '/doctors/:id/services',
    handler: ({ params, body }): DoctorService[] => {
      const doctorId = params.id;
      const inputs = readBody<UpdateDoctorServicesBody>(body).services ?? [];
      const chosen = new Set(inputs.map((input) => input.serviceId));
      SERVICES.forEach((service) => {
        const has = service.doctorIds.includes(doctorId);
        if (chosen.has(service.id) && !has) service.doctorIds.push(doctorId);
        if (!chosen.has(service.id) && has)
          service.doctorIds = service.doctorIds.filter((id) => id !== doctorId);
      });
      SERVICE_OVERRIDES[doctorId] = Object.fromEntries(
        inputs.map(({ serviceId, price, durationMin }) => [serviceId, { price, durationMin }])
      );
      return doctorServices(doctorId);
    },
  },

  /* ----------------------- availability rules ---------------------- */
  {
    method: 'GET',
    path: '/doctors/:id/availability-rules',
    handler: ({ params }): AvailabilityRule[] => rulesOf(params.id),
  },
  {
    method: 'POST',
    path: '/doctors/:id/availability-rules',
    handler: ({ params, body }): AvailabilityRule => {
      const rule = toRule(params.id, readBody<AvailabilityRuleBody>(body));
      RULES.push(rule);
      resetGenerated();
      return rule;
    },
  },
  {
    method: 'PATCH',
    path: '/availability-rules/:id',
    handler: ({ params, body }): AvailabilityRule => {
      const base = getRule(params.id);
      const data = readBody<AvailabilityRuleBody & { isActive: boolean }>(body);
      const updated = toRule(base.doctorId, data, base);
      if (data.isActive !== undefined) updated.isActive = data.isActive;
      RULES.splice(RULES.indexOf(base), 1, updated);
      resetGenerated();
      return updated;
    },
  },
  {
    method: 'DELETE',
    path: '/availability-rules/:id',
    handler: ({ params }) => {
      RULES.splice(RULES.indexOf(getRule(params.id)), 1);
      resetGenerated();
      return ok;
    },
  },
  {
    method: 'POST',
    path: '/availability-rules/:id/generate',
    handler: ({ params, body }): GenerateSlotsResponse => {
      const rule = getRule(params.id);
      const days = Math.max(1, Number(readBody<GenerateSlotsBody>(body).days) || 30);
      const matching = Array.from({ length: days }, (_, offset) => day(offset)).filter(
        (date) => weekdayOf(date) === rule.dayOfWeek
      ).length;
      rule.generatedUntil = day(days);
      return {
        created: matching * (rule.mode === 'SLOT_BASED' ? capacityOf(rule) : 1),
        generatedUntil: rule.generatedUntil,
      };
    },
  },

  /* ---------------------------- schedule --------------------------- */
  {
    method: 'GET',
    path: '/doctors/:id/schedule/days',
    handler: ({ params, query }): ScheduleDaySummary[] => {
      const from = dayjs(toDate(query.from));
      const to = query.to ? dayjs(toDate(query.to)) : from.add(29, 'day');
      const length = Math.min(62, Math.max(0, to.diff(from, 'day') + 1));
      return Array.from({ length }, (_, offset) =>
        daySummary(params.id, from.add(offset, 'day').format(DATE))
      );
    },
  },
  {
    method: 'GET',
    path: '/doctors/:id/schedule/days/:date',
    handler: ({ params }): ScheduleDayDetail => dayDetail(params.id, toDate(params.date)),
  },
  {
    method: 'PATCH',
    path: '/slots/:id',
    handler: ({ params, body }) => {
      blockedOverrides.set(params.id, !!readBody<{ isBlocked: boolean }>(body).isBlocked);
      return ok;
    },
  },
  {
    method: 'PATCH',
    path: '/appointments/:id/time',
    handler: ({ params, body }) => {
      const { startTime } = readBody<Omit<SetBookingTimeBody, 'appointmentId'>>(body);
      if (!startTime) throw mockError(400, 'الوقت مطلوب');
      bookingTimes.set(params.id, startTime);
      dayOnlyStore.forEach((bookings) =>
        bookings
          .filter((b) => b.appointmentId === params.id)
          .forEach((b) => {
            b.startTime = startTime;
            if (b.status === 'PENDING') b.status = 'CONFIRMED';
          })
      );
      return ok;
    },
  },

  /* ------------------------------ queue ---------------------------- */
  {
    method: 'GET',
    path: '/doctors/:id/queue',
    handler: ({ params, query }): DoctorDayQueue | null => queueOf(params.id, toDate(query.date)),
  },
  {
    method: 'POST',
    path: '/doctors/:id/queue/start',
    handler: ({ params, body }): DoctorDayQueue => {
      const queue = requireQueue(params.id, readBody<{ date: string }>(body).date);
      const first = nextWaiting(queue, 0);
      if (!first) throw mockError(400, 'لا يوجد مرضى في الانتظار');
      callBooking(queue, first);
      return queue;
    },
  },
  {
    method: 'POST',
    path: '/doctors/:id/queue/next',
    handler: ({ params, body }): DoctorDayQueue => {
      const data = readBody<Omit<AdvanceQueueArgs, 'doctorId'>>(body);
      const queue = requireQueue(params.id, data.date);
      const current = currentBooking(queue);
      if (data.completeCurrent && current) current.status = 'COMPLETED';
      callBooking(queue, nextWaiting(queue));
      return queue;
    },
  },
  {
    method: 'POST',
    path: '/doctors/:id/queue/skip',
    handler: ({ params, body }): DoctorDayQueue => {
      const data = readBody<Omit<QueueBookingArgs, 'doctorId'>>(body);
      const queue = requireQueue(params.id, data.date);
      const booking = findQueueBooking(queue, data.appointmentId);
      const wasCurrent = booking === currentBooking(queue);
      booking.skippedAt = dayjs().toISOString();
      // Skipping the patient being served calls the next one.
      if (wasCurrent) callBooking(queue, nextWaiting(queue));
      return queue;
    },
  },
  {
    method: 'POST',
    path: '/doctors/:id/queue/recall',
    handler: ({ params, body }): DoctorDayQueue => {
      const data = readBody<Omit<QueueBookingArgs, 'doctorId'>>(body);
      const queue = requireQueue(params.id, data.date);
      const booking = findQueueBooking(queue, data.appointmentId);
      booking.skippedAt = null;
      // A recalled patient is called in now.
      callBooking(queue, booking);
      return queue;
    },
  },
  {
    method: 'POST',
    path: '/doctors/:id/queue/check-in',
    handler: ({ params, body }): DoctorDayQueue => {
      const data = readBody<Omit<QueueBookingArgs, 'doctorId'>>(body);
      const queue = requireQueue(params.id, data.date);
      const booking = findQueueBooking(queue, data.appointmentId);
      if (!booking.arrivedAt) {
        booking.arrivedAt = dayjs().toISOString();
        booking.arrivalOrder = queue.nextArrival;
        queue.nextArrival += 1;
        if (booking.status === 'PENDING') booking.status = 'CONFIRMED';
      }
      return queue;
    },
  },
  {
    method: 'PATCH',
    path: '/doctors/:id/queue/settings',
    handler: ({ params, body }): DoctorDayQueue => {
      const data = readBody<Omit<UpdateQueueSettingsArgs, 'doctorId'>>(body);
      const queue = requireQueue(params.id, data.date);
      queue.trackCurrentOrder = !!data.trackCurrentOrder;
      return queue;
    },
  },
];

export default routes;
