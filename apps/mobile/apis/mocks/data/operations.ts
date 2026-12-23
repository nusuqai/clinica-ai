/** Seed operation cases for the dummy-data layer. TEMPORARY — see apis/mocks/router.ts. */
import { Attachment, OperationSource, OperationStatus, PaymentMethod } from '@/apis/@types/common';
import {
  OperationChecklistItem,
  OperationDetail,
  OperationEvent,
  OperationPayment,
} from '@/apis/services/operations/types';
import { MEMBERS, findBranch, findDoctor, findPatient, findService } from '../seed';
import { at, day, placeholderFile, placeholderImage } from '../utils';

export const CHECKLIST_LABELS = [
  'تحاليل الدم الشاملة',
  'رسم قلب',
  'أشعة مقطعية',
  'توقيع إقرار الموافقة',
  'صيام 8 ساعات قبل العملية',
];

export const STATUS_LABEL: Record<OperationStatus, string> = {
  REQUESTED: 'طلب جديد',
  PREPARING: 'قيد التجهيز',
  SCHEDULED: 'تم تحديد الموعد',
  DONE: 'تمت العملية',
  CLOSED: 'مغلقة',
  CANCELLED: 'ملغاة',
};

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: 'نقدًا',
  CARD: 'بطاقة',
  BANK_TRANSFER: 'تحويل بنكي',
  WALLET: 'محفظة إلكترونية',
  INSURANCE: 'تأمين',
};

interface Spec {
  patientId: string;
  serviceId: string | null;
  name?: string;
  price?: string | null;
  doctorId: string | null;
  status: OperationStatus;
  source: OperationSource;
  /** Day offset of the scheduled date. */
  date: number | null;
  time: string | null;
  branchId: string | null;
  hospital: string | null;
  payments: [string, PaymentMethod | null][];
  checklistDone: number;
  coordinatorId: string | null;
  createdDaysAgo: number;
  anesthesia?: string | null;
  requestNote?: string;
  conversationId?: string;
  cancelReason?: string;
  notes?: string;
  attachments?: number;
}

const SPECS: Spec[] = [
  {
    patientId: 'pt-2',
    serviceId: 'svc-15',
    doctorId: 'doc-5',
    status: 'REQUESTED',
    source: 'PATIENT_AI',
    date: null,
    time: null,
    branchId: null,
    hospital: null,
    payments: [],
    checklistDone: 0,
    coordinatorId: null,
    createdDaysAgo: 0,
    requestNote:
      'عايزة أعمل عملية تجميل أنف، عندي انحراف بسيط ومحتاجة أعرف التكلفة والمدة. ينفع الشهر الجاي؟',
    conversationId: 'conv-2',
  },
  {
    patientId: 'pt-7',
    serviceId: 'svc-5',
    doctorId: 'doc-1',
    status: 'REQUESTED',
    source: 'PATIENT_AI',
    date: null,
    time: null,
    branchId: 'br-1',
    hospital: null,
    payments: [],
    checklistDone: 0,
    coordinatorId: null,
    createdDaysAgo: 1,
    requestNote: 'محتاج أزرع ضرس في الفك السفلي، خلعته من سنة. هل في تقسيط؟',
    conversationId: 'conv-2',
  },
  {
    patientId: 'pt-12',
    serviceId: null,
    name: 'رفع الجفون',
    price: '18000',
    doctorId: null,
    status: 'REQUESTED',
    source: 'STAFF',
    date: null,
    time: null,
    branchId: null,
    hospital: null,
    payments: [],
    checklistDone: 0,
    coordinatorId: 'mem-2',
    createdDaysAgo: 2,
    notes: 'المريضة اتصلت تستفسر، محتاجين نحدد الجراح.',
  },
  {
    patientId: 'pt-4',
    serviceId: 'svc-14',
    doctorId: 'doc-5',
    status: 'PREPARING',
    source: 'STAFF',
    date: null,
    time: null,
    branchId: null,
    hospital: 'مستشفى السلام الدولي',
    payments: [['10000', 'CASH']],
    checklistDone: 2,
    coordinatorId: 'mem-4',
    createdDaysAgo: 6,
    anesthesia: 'تخدير كلي',
    attachments: 1,
  },
  {
    patientId: 'pt-9',
    serviceId: 'svc-5',
    doctorId: 'doc-1',
    status: 'PREPARING',
    source: 'PATIENT_AI',
    date: null,
    time: null,
    branchId: 'br-2',
    hospital: null,
    payments: [['3000', 'WALLET']],
    checklistDone: 1,
    coordinatorId: 'mem-3',
    createdDaysAgo: 4,
    anesthesia: 'تخدير موضعي',
    requestNote: 'عندي فراغ بين الأسنان الأمامية وعايز حل ثابت.',
    conversationId: 'conv-2',
  },
  {
    patientId: 'pt-15',
    serviceId: 'svc-15',
    doctorId: 'doc-5',
    status: 'PREPARING',
    source: 'STAFF',
    date: null,
    time: null,
    branchId: 'br-3',
    hospital: null,
    payments: [],
    checklistDone: 3,
    coordinatorId: 'mem-4',
    createdDaysAgo: 9,
    anesthesia: 'تخدير كلي',
  },
  {
    patientId: 'pt-1',
    serviceId: 'svc-5',
    doctorId: 'doc-1',
    status: 'SCHEDULED',
    source: 'STAFF',
    date: 0,
    time: '14:00',
    branchId: 'br-1',
    hospital: null,
    payments: [['6000', 'CARD']],
    checklistDone: 4,
    coordinatorId: 'mem-4',
    createdDaysAgo: 12,
    anesthesia: 'تخدير موضعي',
    attachments: 2,
  },
  {
    patientId: 'pt-18',
    serviceId: 'svc-14',
    doctorId: 'doc-5',
    status: 'SCHEDULED',
    source: 'PATIENT_AI',
    date: 1,
    time: '09:00',
    branchId: null,
    hospital: 'مستشفى دار الفؤاد',
    payments: [
      ['15000', 'BANK_TRANSFER'],
      ['5000', 'CASH'],
    ],
    checklistDone: 5,
    coordinatorId: 'mem-4',
    createdDaysAgo: 15,
    anesthesia: 'تخدير كلي',
    requestNote: 'عايزة شفط دهون للبطن والجنبين.',
    conversationId: 'conv-2',
    attachments: 1,
  },
  {
    patientId: 'pt-22',
    serviceId: 'svc-15',
    doctorId: 'doc-5',
    status: 'SCHEDULED',
    source: 'STAFF',
    date: 3,
    time: '11:30',
    branchId: 'br-3',
    hospital: null,
    payments: [['20000', 'INSURANCE']],
    checklistDone: 2,
    coordinatorId: 'mem-3',
    createdDaysAgo: 10,
    anesthesia: 'تخدير كلي',
  },
  {
    patientId: 'pt-11',
    serviceId: null,
    name: 'خلع ضرس عقل جراحي',
    price: '2500',
    doctorId: 'doc-1',
    status: 'SCHEDULED',
    source: 'STAFF',
    date: 4,
    time: '16:00',
    branchId: 'br-2',
    hospital: null,
    payments: [],
    checklistDone: 1,
    coordinatorId: null,
    createdDaysAgo: 3,
    anesthesia: 'تخدير موضعي',
  },
  {
    patientId: 'pt-5',
    serviceId: 'svc-5',
    doctorId: 'doc-1',
    status: 'DONE',
    source: 'STAFF',
    date: -3,
    time: '12:00',
    branchId: 'br-1',
    hospital: null,
    payments: [
      ['8000', 'CASH'],
      ['2000', 'CARD'],
    ],
    checklistDone: 5,
    coordinatorId: 'mem-4',
    createdDaysAgo: 25,
    anesthesia: 'تخدير موضعي',
    attachments: 2,
  },
  {
    patientId: 'pt-26',
    serviceId: 'svc-14',
    doctorId: 'doc-5',
    status: 'DONE',
    source: 'PATIENT_AI',
    date: -6,
    time: '10:00',
    branchId: null,
    hospital: 'مستشفى السلام الدولي',
    payments: [['35000', 'BANK_TRANSFER']],
    checklistDone: 5,
    coordinatorId: 'mem-4',
    createdDaysAgo: 30,
    anesthesia: 'تخدير كلي',
    requestNote: 'محتاجة شفط دهون للذراعين.',
    conversationId: 'conv-2',
  },
  {
    patientId: 'pt-14',
    serviceId: 'svc-15',
    doctorId: 'doc-5',
    status: 'CLOSED',
    source: 'STAFF',
    date: -20,
    time: '09:30',
    branchId: 'br-3',
    hospital: null,
    payments: [
      ['25000', 'CARD'],
      ['20000', 'CASH'],
    ],
    checklistDone: 5,
    coordinatorId: 'mem-3',
    createdDaysAgo: 50,
    anesthesia: 'تخدير كلي',
    notes: 'تمت المتابعة بعد أسبوعين والنتيجة ممتازة.',
    attachments: 1,
  },
  {
    patientId: 'pt-3',
    serviceId: 'svc-5',
    doctorId: 'doc-1',
    status: 'CLOSED',
    source: 'STAFF',
    date: -35,
    time: '13:00',
    branchId: 'br-2',
    hospital: null,
    payments: [['12000', 'CASH']],
    checklistDone: 5,
    coordinatorId: null,
    createdDaysAgo: 60,
    anesthesia: 'تخدير موضعي',
  },
  {
    patientId: 'pt-20',
    serviceId: 'svc-14',
    doctorId: 'doc-5',
    status: 'CANCELLED',
    source: 'PATIENT_AI',
    date: null,
    time: null,
    branchId: null,
    hospital: 'مستشفى دار الفؤاد',
    payments: [],
    checklistDone: 1,
    coordinatorId: 'mem-4',
    createdDaysAgo: 18,
    requestNote: 'عايزة أعرف تفاصيل عملية شفط الدهون.',
    conversationId: 'conv-2',
    cancelReason: 'المريضة قررت تأجيل العملية لأسباب مادية',
  },
  {
    patientId: 'pt-8',
    serviceId: null,
    name: 'شد البطن',
    price: '40000',
    doctorId: 'doc-5',
    status: 'CANCELLED',
    source: 'STAFF',
    date: 8,
    time: '10:00',
    branchId: 'br-3',
    hospital: null,
    payments: [['5000', 'CASH']],
    checklistDone: 2,
    coordinatorId: 'mem-3',
    createdDaysAgo: 22,
    cancelReason: 'نتيجة التحاليل غير مناسبة حاليًا، يعاد التقييم بعد 3 شهور',
  },
  {
    patientId: 'pt-28',
    serviceId: 'svc-5',
    doctorId: 'doc-1',
    status: 'REQUESTED',
    source: 'STAFF',
    date: null,
    time: null,
    branchId: 'br-1',
    hospital: null,
    payments: [],
    checklistDone: 0,
    coordinatorId: 'mem-2',
    createdDaysAgo: 0,
  },
  {
    patientId: 'pt-24',
    serviceId: 'svc-15',
    doctorId: 'doc-5',
    status: 'SCHEDULED',
    source: 'STAFF',
    date: 6,
    time: '12:00',
    branchId: null,
    hospital: 'مستشفى كليوباترا',
    payments: [['10000', 'WALLET']],
    checklistDone: 3,
    coordinatorId: 'mem-4',
    createdDaysAgo: 8,
    anesthesia: 'تخدير كلي',
  },
];

const ORDER: OperationStatus[] = ['REQUESTED', 'PREPARING', 'SCHEDULED', 'DONE', 'CLOSED'];

const memberName = (id: string | null) => MEMBERS.find((m) => m.id === id)?.fullName ?? null;

const attachmentsFor = (opId: string, count: number, createdDaysAgo: number): Attachment[] =>
  [
    {
      id: `${opId}-att-1`,
      fileName: 'تحاليل_الدم.pdf',
      contentType: 'application/pdf',
      size: 248_000,
      kind: 'pdf' as const,
      url: placeholderFile('تحاليل_الدم.pdf'),
      createdAt: at(-createdDaysAgo + 1, 11),
    },
    {
      id: `${opId}-att-2`,
      fileName: 'أشعة.jpg',
      contentType: 'image/jpeg',
      size: 1_320_000,
      kind: 'image' as const,
      url: placeholderImage(`${opId}-xray`),
      createdAt: at(-createdDaysAgo + 2, 13),
    },
  ].slice(0, count);

const buildCase = (spec: Spec, index: number): OperationDetail => {
  const id = `op-${index + 1}`;
  const patient = findPatient(spec.patientId);
  const service = spec.serviceId ? findService(spec.serviceId) : null;
  const doctor = spec.doctorId ? findDoctor(spec.doctorId) : null;
  const branch = spec.branchId ? findBranch(spec.branchId) : null;
  const created = -spec.createdDaysAgo;
  const coordinatorName = memberName(spec.coordinatorId);
  const actor = coordinatorName ?? 'هاني مراد';

  const checklist: OperationChecklistItem[] = CHECKLIST_LABELS.map((label, i) => ({
    id: `${id}-chk-${i + 1}`,
    label,
    sortOrder: i,
    doneAt: i < spec.checklistDone ? at(created + 1, 10 + i) : null,
    doneByName: i < spec.checklistDone ? actor : null,
  }));

  const payments: OperationPayment[] = spec.payments.map(([amount, method], i) => ({
    id: `${id}-pay-${i + 1}`,
    amount,
    method,
    note: i === 0 ? 'مقدم حجز العملية' : 'دفعة ثانية',
    paidAt: at(Math.min(created + 2 + i * 3, 0), 12),
  }));

  const events: OperationEvent[] = [
    {
      id: `${id}-ev-1`,
      actorName: spec.source === 'PATIENT_AI' ? null : actor,
      type: 'CREATED',
      text:
        spec.source === 'PATIENT_AI'
          ? 'وصل الطلب من المساعد الذكي عبر واتساب'
          : `أنشأ ${actor} الحالة`,
      createdAt: at(created, 9),
    },
  ];
  const reached = spec.status === 'CANCELLED' ? -1 : ORDER.indexOf(spec.status);
  ORDER.slice(1, reached + 1).forEach((status, i) => {
    events.push({
      id: `${id}-ev-s${i}`,
      actorName: actor,
      type: status === 'SCHEDULED' ? 'SCHEDULED' : 'STATUS_CHANGED',
      text:
        status === 'SCHEDULED' && spec.date !== null
          ? `تم تحديد موعد العملية يوم ${day(spec.date)} الساعة ${spec.time}`
          : `تغيرت الحالة إلى «${STATUS_LABEL[status]}»`,
      createdAt: at(Math.min(created + 1 + i * 2, 0), 10 + i),
    });
  });
  payments.forEach((p, i) =>
    events.push({
      id: `${id}-ev-p${i}`,
      actorName: actor,
      type: 'PAYMENT_ADDED',
      text: `تم تسجيل دفعة ${p.amount} ج.م (${p.method ? METHOD_LABEL[p.method] : 'بدون طريقة'})`,
      createdAt: p.paidAt,
    })
  );
  if (spec.status === 'CANCELLED')
    events.push({
      id: `${id}-ev-c`,
      actorName: actor,
      type: 'STATUS_CHANGED',
      text: `أُلغيت الحالة: ${spec.cancelReason ?? ''}`,
      createdAt: at(Math.min(created + 5, 0), 15),
    });
  events.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const done = spec.status === 'DONE' || spec.status === 'CLOSED';
  const price = spec.price !== undefined ? spec.price : (service?.price ?? null);

  return {
    id,
    patientId: patient.id,
    patient: { id: patient.id, fullName: patient.fullName, phone: patient.phone },
    serviceId: service?.id ?? null,
    name: service?.name ?? spec.name ?? 'عملية',
    status: spec.status,
    source: spec.source,
    doctorId: doctor?.id ?? null,
    doctorName: doctor?.fullName ?? null,
    branchId: branch?.id ?? null,
    branchName: branch?.name ?? null,
    hospitalName: spec.hospital,
    scheduledDate: spec.date !== null ? day(spec.date) : null,
    startTime: spec.time,
    durationMin: spec.date !== null ? (service?.durationMin ?? 60) : null,
    blockSchedule: spec.date !== null && index % 2 === 0,
    anesthesia: spec.anesthesia ?? null,
    price,
    paidTotal: String(spec.payments.reduce((sum, [amount]) => sum + Number(amount), 0)),
    consentSigned: spec.checklistDone >= 4,
    preOpInstructions:
      spec.status === 'REQUESTED'
        ? null
        : 'الصيام 8 ساعات قبل العملية، إيقاف الأسبرين قبلها بأسبوع، والحضور قبل الموعد بساعة.',
    postOpInstructions: done
      ? 'الراحة التامة 3 أيام، الالتزام بالمضاد الحيوي والمسكن، وعدم رفع أشياء ثقيلة لمدة أسبوعين.'
      : null,
    requestNote: spec.requestNote ?? null,
    notes: spec.notes ?? null,
    coordinatorId: spec.coordinatorId,
    coordinatorName,
    conversationId: spec.conversationId ?? null,
    cancelReason: spec.cancelReason ?? null,
    doneAt: done && spec.date !== null ? at(spec.date, 17) : null,
    createdAt: at(created, 9),
    checklist,
    payments,
    events,
    attachments: attachmentsFor(id, spec.attachments ?? 0, spec.createdDaysAgo),
  };
};

/** Mutable in-memory store (mutations edit these objects). */
export const OPERATIONS: OperationDetail[] = SPECS.map(buildCase);

/** The case that reports a surgeon conflict when scheduling. */
export const CONFLICT_CASE_ID = 'op-5';
