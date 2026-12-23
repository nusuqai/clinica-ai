/** Dummy-data routes for the appointments feature. TEMPORARY — see apis/mocks/router.ts. */
import dayjs from 'dayjs';
import {
  AppointmentStatus,
  Attachment,
  AvailabilityMode,
  Money,
  TimeString,
} from '@/apis/@types/common';
import {
  AddableService,
  AppointmentDetail,
  AppointmentFeedback,
  AppointmentItem,
  AppointmentListItem,
  AppointmentStatusCounts,
  AvailabilitySlot,
  AvailableDay,
  CompleteVisitBody,
  CompleteVisitResponse,
  CompletionDraft,
  CompletionLine,
  CreateAppointmentBody,
  DayAvailability,
  MoveAppointmentBody,
  RenameAttachmentBody,
  UpdateAppointmentStatusBody,
} from '@/apis/services/appointments/types';
import {
  MockPatientPackage,
  allHoldings,
  doctorMode,
  packagesOfPatient,
  pricingOf,
} from '../data/appointments';
import { MockRoute, mockError } from '../router';
import {
  APPOINTMENTS,
  PATIENTS,
  SERVICES,
  SeedAppointment,
  findBranch,
  findDoctor,
  findPatient,
  findService,
  specialtyName,
} from '../seed';
import { isMockDoctor, mockDoctorId } from '../session';
import {
  matchesSearch,
  newId,
  paginate,
  placeholderFile,
  placeholderImage,
  readBody,
} from '../utils';

/* ─── Per-appointment details the seed doesn't carry ──────────────────────── */

interface AppointmentExtra {
  mode: AvailabilityMode;
  scheduledTime: TimeString | null;
  orderNumber: number | null;
  doctorNotes: string | null;
  items: AppointmentItem[];
  attachments: Attachment[];
  feedback: AppointmentFeedback | null;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  arrivedAt: string | null;
}

const DOCTOR_NOTES = [
  'المريض يحتاج متابعة بعد أسبوعين، مع الالتزام بالعلاج الموصوف.',
  'تم شرح خطة العلاج للمريض بالتفصيل، ووافق على البدء الجلسة القادمة.',
  'لا توجد مضاعفات. يُنصح بتجنب الأكل لمدة ساعة.',
  'الحالة تتحسن بشكل ملحوظ مقارنة بالزيارة السابقة.',
];

const FEEDBACK_COMMENTS = [
  'الدكتور ممتاز جدًا وشرح لي كل حاجة بهدوء.',
  'المعاد اتأخر شوية بس الخدمة كويسة.',
  null,
  'تجربة رائعة والمكان نظيف ومنظم.',
];

const money = (value: number): Money => String(Math.round(value * 100) / 100);

const seedIndex = (id: string) => {
  const n = Number(id.replace('apt-', ''));
  return Number.isFinite(n) ? n - 1 : -1;
};

const toTime = (minutes: number): TimeString =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + (m || 0);
};

/** A deterministic 0..99 number for a string (keeps availability stable between calls). */
const hash = (value: string) =>
  [...value].reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 100003, 7) % 100;

const today = () => dayjs().format('YYYY-MM-DD');
const isOpen = (status: AppointmentStatus) => status === 'PENDING' || status === 'CONFIRMED';

const makeAttachment = (aptId: string, k: number, kind: 'image' | 'pdf'): Attachment => {
  const fileName = kind === 'image' ? `صورة-أشعة-${k + 1}.jpg` : `تقرير-التحاليل-${k + 1}.pdf`;
  return {
    id: `${aptId}-att-${k + 1}`,
    fileName,
    contentType: kind === 'image' ? 'image/jpeg' : 'application/pdf',
    size: kind === 'image' ? 482_000 + k * 1200 : 1_240_000,
    kind,
    url: kind === 'image' ? placeholderImage(`${aptId}-${k}`) : placeholderFile(fileName),
    createdAt: dayjs()
      .subtract(k + 2, 'day')
      .toISOString(),
  };
};

interface ItemOptions {
  quantity?: number;
  offer?: { label: string; percent: number };
  pkg?: MockPatientPackage;
  isPreCheck?: boolean;
  preCheckStatus?: AppointmentItem['preCheckStatus'];
  preCheckNote?: string | null;
  completed?: boolean;
  /** Price recorded after the service (AFTER_SERVICE / STARTING_FROM). */
  recordedPrice?: number;
}

function makeItem(
  aptId: string,
  k: number,
  serviceId: string,
  doctorId: string,
  o: ItemOptions
): AppointmentItem {
  const service = findService(serviceId);
  const pricing = pricingOf(serviceId);
  const quantity = o.quantity ?? 1;
  const base = service.price === null ? null : Number(service.price);
  let unit: number | null = base;
  if (pricing.type === 'FREE') unit = 0;
  if (pricing.type === 'AFTER_SERVICE') unit = o.recordedPrice ?? null;
  if (pricing.type === 'STARTING_FROM' && o.recordedPrice) unit = o.recordedPrice;
  const discount = o.offer && unit !== null ? (unit * o.offer.percent) / 100 : null;
  if (discount !== null && unit !== null) unit -= discount;
  if (o.pkg) unit = 0;
  const total = unit === null ? null : unit * quantity;
  return {
    id: `${aptId}-item-${k + 1}`,
    serviceId,
    serviceName: service.name,
    doctorId,
    quantity,
    basePrice: base === null ? null : money(base),
    offerId: o.offer ? 'offer-1' : null,
    offerLabel: o.offer?.label ?? null,
    discount: discount === null ? null : money(discount),
    unitPrice: unit === null ? null : money(unit),
    total: total === null ? null : money(total),
    durationMin: service.durationMin,
    patientPackageId: o.pkg?.id ?? null,
    packageName: o.pkg?.name ?? null,
    balanceId: o.pkg ? `${o.pkg.id}-bal` : null,
    finalQuantity: o.completed ? quantity : null,
    finalTotal: o.completed && total !== null ? money(total) : null,
    uncoveredQuantity: null,
    isPreCheck: o.isPreCheck ?? false,
    preCheckStatus: o.preCheckStatus ?? null,
    preCheckNote: o.preCheckNote ?? null,
    pricingType: pricing.type,
    unitLabel: pricing.unitLabel ?? null,
  };
}

/** Service lines for a seed appointment: its services plus a few extras for variety. */
function buildItems(a: SeedAppointment, i: number): AppointmentItem[] {
  const completed = a.status === 'COMPLETED';
  const items: AppointmentItem[] = [];
  const push = (serviceId: string, o: ItemOptions = {}) =>
    items.push(makeItem(a.id, items.length, serviceId, a.doctorId, { completed, ...o }));
  const packages = packagesOfPatient(a.patientId);
  const packageFor = (serviceId: string) => packages.find((p) => p.serviceIds.includes(serviceId));

  const hasPreCheck = (a.doctorId === 'doc-1' || a.doctorId === 'doc-3') && i % 3 === 2;

  a.serviceIds.forEach((serviceId) => {
    const pkg = packageFor(serviceId);
    push(serviceId, {
      pkg,
      isPreCheck: hasPreCheck && serviceId === 'svc-1',
      offer: i % 7 === 0 && !pkg ? { label: 'خصم 20% للعملاء الجدد', percent: 20 } : undefined,
    });
  });

  // A treatment that waits on the pre-check decision.
  if (hasPreCheck) {
    const declined = completed && i % 2 === 1;
    push(a.doctorId === 'doc-3' ? 'svc-3' : 'svc-4', {
      quantity: a.doctorId === 'doc-1' ? 2 : 1,
      preCheckStatus: completed ? (declined ? 'DECLINED' : 'APPROVED') : 'PENDING',
      preCheckNote: declined ? 'الحالة لا تحتاج العلاج حاليًا، متابعة بعد 3 شهور.' : null,
      recordedPrice: completed && a.doctorId === 'doc-3' ? 2200 : undefined,
    });
  }
  // pt-1 also uses the yearly cleaning package with doc-1.
  if (a.patientId === 'pt-1' && a.doctorId === 'doc-1') push('svc-2', { pkg: packageFor('svc-2') });
  // pt-2 uses the laser package on the dermatology visit.
  if (a.patientId === 'pt-2' && a.doctorId === 'doc-2') push('svc-7', { pkg: packageFor('svc-7') });
  // Botox priced after the session.
  if (a.doctorId === 'doc-5' && i % 2 === 0)
    push('svc-9', { recordedPrice: completed ? 3500 : undefined });

  return items;
}

const extras = new Map<string, AppointmentExtra>();

function orderNumberOf(a: SeedAppointment) {
  const sameDay = APPOINTMENTS.filter((x) => x.doctorId === a.doctorId && x.date === a.date).sort(
    (x, y) => x.startTime.localeCompare(y.startTime)
  );
  return sameDay.findIndex((x) => x.id === a.id) + 3;
}

function extraOf(a: SeedAppointment): AppointmentExtra {
  const cached = extras.get(a.id);
  if (cached) return cached;
  const i = Math.max(0, seedIndex(a.id));
  let mode = doctorMode(a.doctorId);
  if (mode === 'SLOT_BASED' && i % 10 === 7) mode = 'DAY_ONLY';
  if (mode === 'SLOT_BASED' && i === 22) mode = 'ARRIVAL_BASED';
  const completed = a.status === 'COMPLETED';
  const visitEnd = dayjs(`${a.date}T${a.endTime}`);
  const extra: AppointmentExtra = {
    mode,
    scheduledTime: mode === 'DAY_ONLY' && i % 20 === 7 ? a.startTime : null,
    orderNumber:
      mode === 'ORDER_BASED' || (mode === 'ARRIVAL_BASED' && !isOpen(a.status))
        ? orderNumberOf(a)
        : null,
    doctorNotes:
      completed && i % 3 !== 1
        ? DOCTOR_NOTES[i % DOCTOR_NOTES.length]
        : a.status === 'CONFIRMED' && i % 5 === 0
          ? 'مراجعة نتيجة الأشعة قبل البدء.'
          : null,
    items: buildItems(a, i),
    attachments:
      i % 4 === 0
        ? [
            makeAttachment(a.id, 0, 'image'),
            ...(i % 8 === 0 ? [makeAttachment(a.id, 1, 'pdf')] : []),
          ]
        : [],
    feedback:
      completed && i % 2 === 0
        ? {
            rating: [5, 4, 5, 3][i % 4],
            comment: FEEDBACK_COMMENTS[i % FEEDBACK_COMMENTS.length],
            createdAt: visitEnd.add(3, 'hour').toISOString(),
          }
        : null,
    confirmedAt:
      a.status === 'CONFIRMED' || completed
        ? dayjs(a.createdAt).add(2, 'hour').toISOString()
        : null,
    completedAt: completed ? visitEnd.toISOString() : null,
    cancelledAt: a.status === 'CANCELLED' ? dayjs(a.createdAt).add(1, 'day').toISOString() : null,
    arrivedAt:
      mode === 'ARRIVAL_BASED' && !isOpen(a.status)
        ? dayjs(`${a.date}T${a.startTime}`).toISOString()
        : null,
  };
  extras.set(a.id, extra);
  return extra;
}

/* ─── Shapes ──────────────────────────────────────────────────────────────── */

const patientOf = (a: SeedAppointment) => {
  const p = findPatient(a.patientId);
  return { id: p.id, fullName: p.fullName, phone: p.phone };
};
const doctorOf = (a: SeedAppointment) => {
  const d = findDoctor(a.doctorId);
  return { id: d.id, fullName: d.fullName, specialtyName: specialtyName(d.specialtyId) };
};
const slotOf = (a: SeedAppointment, extra: AppointmentExtra) =>
  extra.mode === 'SLOT_BASED' ? { startTime: a.startTime, endTime: a.endTime } : null;

const toListItem = (a: SeedAppointment): AppointmentListItem => {
  const extra = extraOf(a);
  const branch = findBranch(a.branchId);
  return {
    id: a.id,
    status: a.status,
    mode: extra.mode,
    patient: patientOf(a),
    doctor: doctorOf(a),
    branch: { id: branch.id, name: branch.name },
    bookingDate: a.date,
    slot: slotOf(a, extra),
    scheduledTime: extra.scheduledTime,
    orderNumber: extra.orderNumber,
    patientNotes: a.patientNotes,
    doctorNotes: extra.doctorNotes,
    cancellationReason: a.cancellationReason,
    createdAt: a.createdAt,
  };
};

const sumOf = (values: (Money | null)[]) => {
  const known = values.filter((v): v is Money => v !== null);
  return known.length ? money(known.reduce((acc, v) => acc + Number(v), 0)) : null;
};

const toDetail = (a: SeedAppointment): AppointmentDetail => {
  const extra = extraOf(a);
  const branch = findBranch(a.branchId);
  const duration = extra.items.reduce((acc, item) => acc + item.durationMin * item.quantity, 0);
  const isQueue = extra.mode === 'ORDER_BASED' || extra.mode === 'ARRIVAL_BASED';
  return {
    id: a.id,
    status: a.status,
    mode: extra.mode,
    branchId: a.branchId,
    patientId: a.patientId,
    doctorId: a.doctorId,
    slotId: extra.mode === 'SLOT_BASED' ? `slot-${a.doctorId}-${a.date}-${a.startTime}` : null,
    ruleId: `rule-${a.doctorId}`,
    queueId: isQueue ? `queue-${a.doctorId}-${a.date}` : null,
    bookingDate: a.date,
    orderNumber: extra.orderNumber,
    estimatedDurationMin: duration,
    arrivedAt: extra.arrivedAt,
    scheduledTime: extra.scheduledTime,
    skippedAt: null,
    patientNotes: a.patientNotes,
    doctorNotes: extra.doctorNotes,
    cancelledAt: extra.cancelledAt,
    cancellationReason: a.cancellationReason,
    confirmedAt: extra.confirmedAt,
    completedAt: extra.completedAt,
    totalDurationMin: duration,
    estimatedTotal: sumOf(extra.items.map((item) => item.total)),
    finalTotal: a.status === 'COMPLETED' ? sumOf(extra.items.map((item) => item.finalTotal)) : null,
    createdAt: a.createdAt,
    patient: patientOf(a),
    doctor: doctorOf(a),
    branch: { id: branch.id, name: branch.name, address: branch.address },
    slot: slotOf(a, extra),
    queue:
      isQueue && a.date === today() && isOpen(a.status) && extra.orderNumber
        ? {
            currentOrder: Math.max(1, extra.orderNumber - 2),
            expectedTime: toTime(16 * 60 + (extra.orderNumber - 1) * 15),
            estimatedWaitMin: 30,
          }
        : null,
    items: extra.items,
    attachments: extra.attachments,
    feedback: extra.feedback,
  };
};

const getSeed = (id: string) => {
  const a = APPOINTMENTS.find((x) => x.id === id);
  if (!a) throw mockError(404, 'الموعد غير موجود');
  return a;
};

/* ─── Filtering ───────────────────────────────────────────────────────────── */

type Query = Record<string, string | undefined>;

const visible = () =>
  isMockDoctor() ? APPOINTMENTS.filter((a) => a.doctorId === mockDoctorId()) : APPOINTMENTS;

const filtered = (query: Query) =>
  visible().filter((a) => {
    if (query.doctorId && a.doctorId !== query.doctorId) return false;
    if (query.branchId && a.branchId !== query.branchId) return false;
    if (query.patientId && a.patientId !== query.patientId) return false;
    if (query.date && a.date !== query.date) return false;
    const patient = findPatient(a.patientId);
    return matchesSearch(query.search, patient.fullName, patient.phone);
  });

const byTime = (a: SeedAppointment, b: SeedAppointment) =>
  (a.date + a.startTime).localeCompare(b.date + b.startTime);

/* ─── Availability ────────────────────────────────────────────────────────── */

const SLOT_START = 10 * 60;
const SLOT_END = 18 * 60;
const SLOT_STEP = 30;
const QUEUE_CAPACITY = 20;

const isClosed = (date: string, doctorId: string) =>
  dayjs(date).day() === 5 || hash(`${doctorId}-${date}-closed`) < 8;
const isFullDay = (date: string, doctorId: string) =>
  date !== today() && hash(`${doctorId}-${date}-full`) < 15;

const bookedOn = (doctorId: string, date: string) =>
  APPOINTMENTS.filter(
    (a) => a.doctorId === doctorId && a.date === date && a.status !== 'CANCELLED'
  );

function slotsFor(doctorId: string, date: string): AvailabilitySlot[] {
  const taken = new Set(bookedOn(doctorId, date).map((a) => a.startTime));
  const full = isFullDay(date, doctorId);
  const now = dayjs();
  const slots: AvailabilitySlot[] = [];
  for (let m = SLOT_START; m < SLOT_END; m += SLOT_STEP) {
    const startTime = toTime(m);
    const isPast = dayjs(`${date}T${startTime}`).isBefore(now);
    slots.push({
      id: `slot-${doctorId}-${date}-${startTime}`,
      startTime,
      endTime: toTime(m + SLOT_STEP),
      isAvailable:
        !full && !isPast && !taken.has(startTime) && hash(`${doctorId}-${date}-${m}`) >= 30,
    });
  }
  return slots;
}

function dayAvailability(doctorId: string, date: string): DayAvailability {
  const mode = doctorMode(doctorId);
  const base: DayAvailability = {
    date,
    mode,
    ruleId: `rule-${doctorId}`,
    isAvailable: false,
    unavailableReason: null,
    slots: [],
    queue: null,
    dayStart: null,
    dayEnd: null,
  };
  if (isClosed(date, doctorId))
    return {
      ...base,
      ruleId: null,
      unavailableReason:
        dayjs(date).day() === 5 ? 'العيادة مغلقة يوم الجمعة' : 'الطبيب في إجازة هذا اليوم',
    };
  const full = isFullDay(date, doctorId);
  if (mode === 'SLOT_BASED') {
    const slots = slotsFor(doctorId, date);
    const any = slots.some((s) => s.isAvailable);
    return {
      ...base,
      slots,
      isAvailable: any,
      unavailableReason: any ? null : 'كل المواعيد محجوزة في هذا اليوم',
    };
  }
  if (mode === 'DAY_ONLY')
    return {
      ...base,
      isAvailable: !full,
      unavailableReason: full ? 'تم الوصول للحد الأقصى للحجوزات' : null,
      dayStart: '12:00',
      dayEnd: '20:00',
    };
  const booked = full ? QUEUE_CAPACITY : 4 + bookedOn(doctorId, date).length + (hash(date) % 8);
  const nextOrder = booked < QUEUE_CAPACITY ? booked + 1 : null;
  return {
    ...base,
    isAvailable: nextOrder !== null,
    unavailableReason: nextOrder === null ? 'اكتمل عدد الحجوزات في هذا اليوم' : null,
    queue: {
      nextOrder: mode === 'ORDER_BASED' ? nextOrder : null,
      bookedCount: booked,
      capacity: QUEUE_CAPACITY,
      startTime: '16:00',
      endTime: '21:00',
      expectedTime: nextOrder ? toTime(16 * 60 + (nextOrder - 1) * 15) : null,
    },
  };
}

/* ─── Complete visit ──────────────────────────────────────────────────────── */

const findHolding = (id: string | null | undefined) => allHoldings().find((p) => p.id === id);

function completionLine(item: AppointmentItem): CompletionLine {
  const pricing = pricingOf(item.serviceId);
  const pkg = findHolding(item.patientPackageId);
  let input: CompletionLine['input'] = 'none';
  if (pkg) input = pkg.creditType === 'UNITS' ? 'units' : 'none';
  else if (pricing.type === 'AFTER_SERVICE' || pricing.type === 'STARTING_FROM') input = 'price';
  else if (pricing.type === 'PER_UNIT' || pricing.type === 'TIERED') input = 'quantity';
  return {
    itemId: item.id,
    serviceId: item.serviceId,
    serviceName: item.serviceName,
    pricingType: item.pricingType,
    unitLabel: item.unitLabel,
    priceMin: pricing.min ?? null,
    priceMax: pricing.max ?? null,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    total: item.total,
    offerLabel: item.offerLabel,
    input,
    isPreCheck: item.isPreCheck,
    needsDecision: item.preCheckStatus === 'PENDING',
    package: pkg
      ? {
          id: pkg.id,
          name: pkg.name,
          creditType: pkg.creditType,
          available: pkg.available,
          paymentStatus: pkg.paymentStatus,
        }
      : null,
  };
}

function completionDraft(a: SeedAppointment): CompletionDraft {
  const extra = extraOf(a);
  const booked = new Set(extra.items.map((item) => item.serviceId));
  const packages = packagesOfPatient(a.patientId);
  const addable: AddableService[] = SERVICES.filter(
    (s) =>
      s.isActive &&
      !booked.has(s.id) &&
      s.kind !== 'OPERATION' &&
      (s.doctorIds.includes(a.doctorId) || packages.some((p) => p.serviceIds.includes(s.id)))
  ).map((s) => {
    const pricing = pricingOf(s.id);
    return {
      id: s.id,
      name: s.name,
      pricingType: pricing.type,
      unitLabel: pricing.unitLabel ?? null,
      priceMin: pricing.min ?? s.price,
      priceMax: pricing.max ?? null,
      packages: packages
        .filter((p) => p.serviceIds.includes(s.id))
        .map((p) => ({
          patientPackageId: p.id,
          name: p.name,
          creditType: p.creditType,
          available: p.available,
        })),
    };
  });
  const usedPackageIds = new Set(extra.items.map((item) => item.patientPackageId));
  return {
    appointmentId: a.id,
    patientName: findPatient(a.patientId).fullName,
    doctorName: findDoctor(a.doctorId).fullName,
    status: a.status,
    lines: extra.items.map(completionLine),
    addable,
    unpaidPackages: allHoldings()
      .filter((p) => p.paymentStatus === 'UNPAID' && usedPackageIds.has(p.id))
      .map((p) => ({ id: p.id, name: p.name, pricePaid: p.pricePaid })),
  };
}

function applyCompletion(a: SeedAppointment, body: Partial<CompleteVisitBody>) {
  const extra = extraOf(a);
  const lines = body.lines ?? [];
  const consume = (pkg: MockPatientPackage | undefined, quantity: number) => {
    if (pkg) pkg.available = Math.max(0, pkg.available - quantity);
  };

  extra.items = extra.items
    .filter((item) => !lines.find((l) => l.itemId === item.id)?.remove)
    .map((item) => {
      const line = lines.find((l) => l.itemId === item.id);
      const declined = line?.preCheckDecision === 'DECLINED';
      const quantity = declined ? 0 : (line?.finalQuantity ?? item.quantity);
      const unit =
        line?.finalPrice !== undefined && line.finalPrice !== null
          ? line.finalPrice
          : item.unitPrice === null
            ? null
            : Number(item.unitPrice);
      consume(findHolding(item.patientPackageId), quantity);
      return {
        ...item,
        unitPrice: unit === null ? null : money(unit),
        total: unit === null ? null : money(unit * item.quantity),
        finalQuantity: quantity,
        finalTotal: unit === null ? null : money(unit * quantity),
        preCheckStatus: line?.preCheckDecision ?? item.preCheckStatus,
        preCheckNote: line?.preCheckNote ?? item.preCheckNote,
      };
    });

  (body.add ?? []).forEach((add) => {
    const pkg = findHolding(add.patientPackageId);
    const quantity = add.finalQuantity ?? add.quantity ?? 1;
    const item = makeItem(a.id, extra.items.length, add.serviceId, a.doctorId, {
      quantity,
      pkg,
      completed: true,
      recordedPrice: add.finalPrice ?? undefined,
    });
    extra.items.push({ ...item, id: newId(`${a.id}-item`) });
    consume(pkg, quantity);
  });

  (body.confirmPaymentFor ?? []).forEach((id) => {
    const pkg = findHolding(id);
    if (pkg) pkg.paymentStatus = 'PAID';
  });
  a.status = 'COMPLETED';
  a.cancellationReason = null;
  extra.completedAt = new Date().toISOString();
}

/* ─── Routes ──────────────────────────────────────────────────────────────── */

const STATUSES: AppointmentStatus[] = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/appointments',
    handler: ({ query }) => {
      const status = query.status as AppointmentStatus | undefined;
      const items = filtered(query).filter((a) => !status || a.status === status);
      // Open visits soonest first; the rest newest first.
      const sorted =
        status === 'PENDING' || status === 'CONFIRMED'
          ? [...items].sort(byTime)
          : [...items].sort((a, b) => byTime(b, a));
      return paginate(sorted.map(toListItem), query);
    },
  },
  {
    method: 'GET',
    path: '/appointments/counts',
    handler: ({ query }): AppointmentStatusCounts => {
      const items = filtered(query);
      const counts = Object.fromEntries(
        STATUSES.map((s) => [s, items.filter((a) => a.status === s).length])
      ) as Record<AppointmentStatus, number>;
      return { ...counts, total: items.length };
    },
  },
  {
    method: 'GET',
    path: '/patients/:id/appointments',
    handler: ({ params, query }): AppointmentListItem[] =>
      visible()
        .filter((a) => a.patientId === params.id)
        .sort((a, b) => byTime(b, a))
        .slice(0, Number(query.limit) || 20)
        .map(toListItem),
  },
  {
    method: 'GET',
    path: '/appointments/availability/days',
    handler: ({ query }): AvailableDay[] => {
      const doctorId = query.doctorId || 'doc-1';
      const from = query.from ? dayjs(query.from) : dayjs();
      const to = query.to ? dayjs(query.to) : from.add(30, 'day');
      const days: AvailableDay[] = [];
      for (let d = from; !d.isAfter(to, 'day'); d = d.add(1, 'day')) {
        const date = d.format('YYYY-MM-DD');
        if (isClosed(date, doctorId)) continue;
        days.push({
          date,
          mode: doctorMode(doctorId),
          isFull: !dayAvailability(doctorId, date).isAvailable,
        });
      }
      return days;
    },
  },
  {
    method: 'GET',
    path: '/appointments/availability',
    handler: ({ query }): DayAvailability =>
      dayAvailability(query.doctorId || 'doc-1', query.date || today()),
  },
  {
    method: 'POST',
    path: '/appointments',
    handler: ({ body }): AppointmentDetail => {
      const input = readBody<CreateAppointmentBody>(body);
      let patientId = input.patientId;
      if (!patientId && input.newPatient) {
        patientId = newId('pt');
        PATIENTS.unshift({
          id: patientId,
          fullName: input.newPatient.fullName,
          phone: input.newPatient.phone,
          email: null,
          hasAccount: false,
          createdAt: new Date().toISOString(),
        });
      }
      const doctorId = input.doctorId || 'doc-1';
      const doctor = findDoctor(doctorId);
      const date = input.date || today();
      const mode = doctorMode(doctorId);
      const items = input.items?.length
        ? input.items
        : [{ serviceId: SERVICES.find((s) => s.doctorIds.includes(doctorId))?.id ?? 'svc-1' }];
      const duration = items.reduce(
        (acc, item) => acc + findService(item.serviceId).durationMin * (item.quantity ?? 1),
        0
      );
      const slotTime = input.slotId?.split('-').at(-1);
      const start =
        slotTime && /^\d\d:\d\d$/.test(slotTime) ? slotTime : (input.scheduledTime ?? '16:00');
      const appointment: SeedAppointment = {
        id: newId('apt'),
        patientId: patientId ?? PATIENTS[0].id,
        doctorId,
        branchId: input.branchId ?? doctor.branchIds[0],
        serviceIds: items.map((item) => item.serviceId),
        date,
        startTime: start,
        endTime: toTime(toMinutes(start) + Math.max(duration, 15)),
        status: 'PENDING',
        patientNotes: input.patientNotes || null,
        cancellationReason: null,
        createdAt: new Date().toISOString(),
      };
      const orderNumber =
        mode === 'ORDER_BASED' ? (dayAvailability(doctorId, date).queue?.nextOrder ?? 1) : null;
      APPOINTMENTS.push(appointment);
      extras.set(appointment.id, {
        mode,
        scheduledTime: mode === 'DAY_ONLY' ? (input.scheduledTime ?? null) : null,
        orderNumber,
        doctorNotes: null,
        items: items.map((item, k) =>
          makeItem(appointment.id, k, item.serviceId, doctorId, { quantity: item.quantity })
        ),
        attachments: [],
        feedback: null,
        confirmedAt: null,
        completedAt: null,
        cancelledAt: null,
        arrivedAt: null,
      });
      return toDetail(appointment);
    },
  },
  {
    method: 'GET',
    path: '/appointments/:id',
    handler: ({ params }): AppointmentDetail => toDetail(getSeed(params.id)),
  },
  {
    method: 'PATCH',
    path: '/appointments/:id/status',
    handler: ({ params, body }): AppointmentDetail => {
      const a = getSeed(params.id);
      const input = readBody<UpdateAppointmentStatusBody>(body);
      const extra = extraOf(a);
      if (input.status) a.status = input.status;
      const now = new Date().toISOString();
      if (a.status === 'CANCELLED') {
        a.cancellationReason = input.cancellationReason || null;
        extra.cancelledAt = now;
      } else a.cancellationReason = null;
      if (a.status === 'CONFIRMED') extra.confirmedAt = now;
      if (a.status === 'COMPLETED') extra.completedAt = now;
      return toDetail(a);
    },
  },
  {
    method: 'PATCH',
    path: '/appointments/:id/doctor-notes',
    handler: ({ params, body }): AppointmentDetail => {
      const a = getSeed(params.id);
      extraOf(a).doctorNotes = readBody<{ doctorNotes: string | null }>(body).doctorNotes || null;
      return toDetail(a);
    },
  },
  {
    method: 'PATCH',
    path: '/appointments/:id/scheduled-time',
    handler: ({ params, body }): AppointmentDetail => {
      const a = getSeed(params.id);
      const time = readBody<{ scheduledTime: string | null }>(body).scheduledTime ?? null;
      extraOf(a).scheduledTime = time;
      if (time) a.startTime = time;
      return toDetail(a);
    },
  },
  {
    method: 'POST',
    path: '/appointments/:id/move',
    handler: ({ params, body }): AppointmentDetail => {
      const a = getSeed(params.id);
      const { date } = readBody<MoveAppointmentBody>(body);
      if (date) a.date = date;
      return toDetail(a);
    },
  },
  {
    method: 'PATCH',
    path: '/appointments/:id/items/:itemId/price',
    handler: ({ params, body }): AppointmentDetail => {
      const a = getSeed(params.id);
      const { unitPrice } = readBody<{ unitPrice: number }>(body);
      const item = extraOf(a).items.find((x) => x.id === params.itemId);
      if (!item) throw mockError(404, 'الخدمة غير موجودة في الموعد');
      if (unitPrice !== undefined && unitPrice !== null) {
        item.unitPrice = money(Number(unitPrice));
        item.total = money(Number(unitPrice) * item.quantity);
        if (a.status === 'COMPLETED')
          item.finalTotal = money(Number(unitPrice) * (item.finalQuantity ?? item.quantity));
      }
      return toDetail(a);
    },
  },
  {
    method: 'POST',
    path: '/appointments/:id/attachments',
    handler: ({ params, body }): Attachment => {
      const a = getSeed(params.id);
      const file = readBody<{ file: { uri: string; name: string; type: string } }>(body).file;
      const type = file?.type ?? 'image/jpeg';
      const name = file?.name ?? 'مرفق.jpg';
      const kind: Attachment['kind'] = type.startsWith('image/')
        ? 'image'
        : type === 'application/pdf'
          ? 'pdf'
          : 'document';
      const attachment: Attachment = {
        id: newId('att'),
        fileName: name,
        contentType: type,
        size: 350_000,
        kind,
        url: file?.uri ?? (kind === 'image' ? placeholderImage(name) : placeholderFile(name)),
        createdAt: new Date().toISOString(),
      };
      extraOf(a).attachments.push(attachment);
      return attachment;
    },
  },
  {
    method: 'PATCH',
    path: '/appointments/:id/attachments/:attachmentId',
    handler: ({ params, body }): Attachment => {
      const attachment = extraOf(getSeed(params.id)).attachments.find(
        (x) => x.id === params.attachmentId
      );
      if (!attachment) throw mockError(404, 'المرفق غير موجود');
      const { fileName } = readBody<RenameAttachmentBody>(body);
      if (fileName) attachment.fileName = fileName;
      return attachment;
    },
  },
  {
    method: 'DELETE',
    path: '/appointments/:id/attachments/:attachmentId',
    handler: ({ params }) => {
      const extra = extraOf(getSeed(params.id));
      extra.attachments = extra.attachments.filter((x) => x.id !== params.attachmentId);
      return null;
    },
  },
  {
    method: 'GET',
    path: '/appointments/:id/completion',
    handler: ({ params }): CompletionDraft => completionDraft(getSeed(params.id)),
  },
  {
    method: 'POST',
    path: '/appointments/:id/complete',
    handler: ({ params, body }): CompleteVisitResponse => {
      const a = getSeed(params.id);
      const input = readBody<CompleteVisitBody>(body);
      applyCompletion(a, input);
      return { appointment: toDetail(a), rewardsGranted: (input.add ?? []).length > 0 };
    },
  },
];

export default routes;
