/** Dummy-data routes for the operations feature. TEMPORARY — see apis/mocks/router.ts. */
import { Attachment, OperationStatus, UploadFile } from '@/apis/@types/common';
import { SuccessResponse } from '@/apis/@types/general';
import {
  AddOperationPaymentBody,
  ChangeOperationStatusBody,
  CreateOperationBody,
  OperationCounts,
  OperationDetail,
  OperationListFilter,
  OperationListItem,
  OperationMessageKind,
  OperationMessagePreview,
  ScheduleOperationBody,
  SendOperationMessageBody,
  SurgeonConflict,
  UpdateOperationBody,
} from '@/apis/services/operations/types';
import { CONFLICT_CASE_ID, METHOD_LABEL, OPERATIONS, STATUS_LABEL } from '../data/operations';
import { MockRoute, mockError } from '../router';
import { CLINIC, MEMBERS, findBranch, findDoctor, findPatient, findService } from '../seed';
import { isMockDoctor, mockDoctorId, mockUser } from '../session';
import { day, matchesSearch, newId, ok, paginate, placeholderFile, readBody } from '../utils';

const PAST_STATUSES: OperationStatus[] = ['DONE', 'CLOSED', 'CANCELLED'];
const STATUSES: OperationStatus[] = [
  'REQUESTED',
  'PREPARING',
  'SCHEDULED',
  'DONE',
  'CLOSED',
  'CANCELLED',
];

const toListItem = (op: OperationDetail): OperationListItem => ({
  id: op.id,
  name: op.name,
  status: op.status,
  source: op.source,
  patient: op.patient,
  doctorId: op.doctorId,
  doctorName: op.doctorName,
  branchId: op.branchId,
  branchName: op.branchName,
  hospitalName: op.hospitalName,
  scheduledDate: op.scheduledDate,
  startTime: op.startTime,
  price: op.price,
  paidTotal: op.paidTotal,
  checklistTotal: op.checklist.length,
  checklistDone: op.checklist.filter((item) => item.doneAt).length,
  createdAt: op.createdAt,
});

const getCase = (id: string) => {
  const op = OPERATIONS.find((o) => o.id === id);
  if (!op) throw mockError(404, 'الحالة غير موجودة');
  return op;
};

/** Cases visible to the signed-in user (a doctor sees their own), matching the search. */
const visible = (search?: string) =>
  OPERATIONS.filter(
    (op) =>
      (!isMockDoctor() || op.doctorId === mockDoctorId()) &&
      matchesSearch(search, op.name, op.patient.fullName, op.patient.phone, op.doctorName)
  ).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

const matchesFilter = (op: OperationDetail, filter: OperationListFilter) =>
  filter === 'ALL' ||
  (filter === 'OPEN' ? op.status !== 'CLOSED' && op.status !== 'CANCELLED' : op.status === filter);

const actorName = () => mockUser().fullName;
const now = () => new Date().toISOString();

const addEvent = (op: OperationDetail, type: string, text: string) => {
  op.events.unshift({ id: newId('ev'), actorName: actorName(), type, text, createdAt: now() });
};

const previewText = (op: OperationDetail, kind: OperationMessageKind): string => {
  const first = op.patient.fullName.split(' ')[0];
  const when = op.scheduledDate
    ? `يوم ${op.scheduledDate}${op.startTime ? ` الساعة ${op.startTime}` : ''}`
    : 'سيتم تحديد الموعد قريبًا';
  const where = op.hospitalName ?? op.branchName ?? CLINIC.name;
  switch (kind) {
    case 'DETAILS':
      return [
        `أهلًا أ/ ${first}`,
        `تفاصيل عملية ${op.name}:`,
        `📅 ${when}`,
        `📍 ${where}`,
        `👨‍⚕️ ${op.doctorName ?? 'سيتم تحديد الجراح'}`,
        `💰 التكلفة: ${op.price ? `${op.price} ج.م` : 'تحدد بعد الكشف'} (المدفوع ${op.paidTotal} ج.م)`,
        `لأي استفسار ردّ على الرسالة دي. ${CLINIC.name}`,
      ].join('\n');
    case 'PREOP':
      return [
        `أ/ ${first}، دي تعليمات ما قبل عملية ${op.name} (${when}):`,
        op.preOpInstructions ?? 'الصيام 8 ساعات قبل العملية، وإحضار التحاليل والأشعة معاك.',
        'نتمنى لك السلامة 🌷',
      ].join('\n');
    case 'POSTOP':
      return [
        `حمد الله على السلامة أ/ ${first} 🌷`,
        'تعليمات ما بعد العملية:',
        op.postOpInstructions ?? 'الراحة والالتزام بالأدوية الموصوفة، وموعد المتابعة بعد أسبوع.',
        'لو حسيت بألم زيادة أو حرارة كلمنا فورًا.',
      ].join('\n');
    default:
      return `أهلًا أ/ ${first}، `;
  }
};

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/operations',
    handler: ({ query }) => {
      let items = visible(query.search);
      if (query.timeframe) {
        const upcoming = query.timeframe === 'UPCOMING';
        items = items.filter((op) => PAST_STATUSES.includes(op.status) !== upcoming);
        if (upcoming)
          items.sort((a, b) =>
            (a.scheduledDate ?? '9999').localeCompare(b.scheduledDate ?? '9999')
          );
      } else {
        const filter = (query.filter ?? 'OPEN') as OperationListFilter;
        items = items.filter((op) => matchesFilter(op, filter));
      }
      return paginate(items.map(toListItem), query);
    },
  },
  {
    method: 'GET',
    path: '/operations/counts',
    handler: ({ query }): OperationCounts => {
      const items = visible(query.search);
      const count = (filter: OperationListFilter) =>
        items.filter((op) => matchesFilter(op, filter)).length;
      const byStatus = Object.fromEntries(STATUSES.map((s) => [s, count(s)])) as Record<
        OperationStatus,
        number
      >;
      return { OPEN: count('OPEN'), ALL: count('ALL'), ...byStatus };
    },
  },
  {
    method: 'GET',
    path: '/patients/:id/operations',
    handler: ({ params }): OperationListItem[] =>
      OPERATIONS.filter((op) => op.patientId === params.id).map(toListItem),
  },
  {
    method: 'GET',
    path: '/operations/:id',
    handler: ({ params }): OperationDetail => getCase(params.id),
  },
  {
    method: 'POST',
    path: '/operations',
    handler: ({ body }): OperationDetail => {
      const data = readBody<CreateOperationBody>(body);
      const patient = findPatient(data.patientId ?? '');
      const service = data.serviceId ? findService(data.serviceId) : null;
      const doctor = data.doctorId ? findDoctor(data.doctorId) : null;
      const branch = data.branchId ? findBranch(data.branchId) : null;
      const createdAt = now();
      const op: OperationDetail = {
        id: newId('op'),
        patientId: patient.id,
        patient: { id: patient.id, fullName: patient.fullName, phone: patient.phone },
        serviceId: service?.id ?? null,
        name: service?.name ?? data.name ?? 'عملية',
        status: 'REQUESTED',
        source: 'STAFF',
        doctorId: doctor?.id ?? null,
        doctorName: doctor?.fullName ?? null,
        branchId: branch?.id ?? null,
        branchName: branch?.name ?? null,
        hospitalName: data.hospitalName ?? null,
        scheduledDate: null,
        startTime: null,
        durationMin: service?.durationMin ?? null,
        blockSchedule: false,
        anesthesia: null,
        price: data.price ?? service?.price ?? null,
        paidTotal: '0',
        consentSigned: false,
        preOpInstructions: null,
        postOpInstructions: null,
        requestNote: null,
        notes: data.notes ?? null,
        coordinatorId: null,
        coordinatorName: null,
        conversationId: null,
        cancelReason: null,
        doneAt: null,
        createdAt,
        checklist: [],
        payments: [],
        events: [
          {
            id: newId('ev'),
            actorName: actorName(),
            type: 'CREATED',
            text: `أنشأ ${actorName()} الحالة`,
            createdAt,
          },
        ],
        attachments: [],
      };
      OPERATIONS.unshift(op);
      return op;
    },
  },
  {
    method: 'PATCH',
    path: '/operations/:id',
    handler: ({ params, body }): OperationDetail => {
      const op = getCase(params.id);
      const data = readBody<UpdateOperationBody>(body);
      const { serviceId, doctorId, branchId, coordinatorId, ...rest } = data;
      Object.assign(op, rest);
      if (serviceId !== undefined) {
        op.serviceId = serviceId;
        if (serviceId && data.name === undefined) op.name = findService(serviceId).name;
      }
      if (doctorId !== undefined) {
        op.doctorId = doctorId;
        op.doctorName = doctorId ? findDoctor(doctorId).fullName : null;
      }
      if (branchId !== undefined) {
        op.branchId = branchId;
        op.branchName = branchId ? findBranch(branchId).name : null;
      }
      if (coordinatorId !== undefined) {
        op.coordinatorId = coordinatorId;
        op.coordinatorName = MEMBERS.find((m) => m.id === coordinatorId)?.fullName ?? null;
      }
      addEvent(op, 'UPDATED', 'تم تعديل بيانات الحالة');
      return op;
    },
  },
  {
    method: 'POST',
    path: '/operations/:id/status',
    handler: ({ params, body }): OperationDetail => {
      const op = getCase(params.id);
      const data = readBody<ChangeOperationStatusBody>(body);
      if (!data.status) throw mockError(400, 'الحالة مطلوبة');
      op.status = data.status;
      if (data.status === 'CANCELLED') op.cancelReason = data.reason ?? null;
      if (data.status === 'DONE') op.doneAt = now();
      addEvent(
        op,
        'STATUS_CHANGED',
        data.status === 'CANCELLED' && data.reason
          ? `أُلغيت الحالة: ${data.reason}`
          : `تغيرت الحالة إلى «${STATUS_LABEL[data.status]}»`
      );
      return op;
    },
  },
  {
    method: 'GET',
    path: '/operations/:id/conflicts',
    handler: ({ params, query }): SurgeonConflict[] => {
      const op = getCase(params.id);
      if (op.id !== CONFLICT_CASE_ID) return [];
      return [
        {
          kind: 'APPOINTMENT',
          title: 'كشف أسنان — محمد عبد الله',
          date: query.scheduledDate ?? day(2),
          startTime: query.startTime ?? '12:00',
          endTime: '12:20',
        },
      ];
    },
  },
  {
    method: 'POST',
    path: '/operations/:id/schedule',
    handler: ({ params, body }): OperationDetail => {
      const op = getCase(params.id);
      const data = readBody<ScheduleOperationBody>(body);
      op.scheduledDate = data.scheduledDate ?? op.scheduledDate;
      op.startTime = data.startTime ?? op.startTime;
      op.durationMin = data.durationMin ?? op.durationMin;
      if (op.status === 'REQUESTED' || op.status === 'PREPARING') op.status = 'SCHEDULED';
      addEvent(
        op,
        'SCHEDULED',
        `تم تحديد موعد العملية يوم ${op.scheduledDate} الساعة ${op.startTime}`
      );
      return op;
    },
  },
  {
    method: 'GET',
    path: '/operations/:id/messages/preview',
    handler: ({ params, query }): OperationMessagePreview => ({
      text: previewText(getCase(params.id), (query.kind ?? 'DETAILS') as OperationMessageKind),
    }),
  },
  {
    method: 'POST',
    path: '/operations/:id/messages',
    handler: ({ params, body }): SuccessResponse => {
      const op = getCase(params.id);
      readBody<SendOperationMessageBody>(body);
      addEvent(op, 'MESSAGE_SENT', 'تم إرسال رسالة واتساب للمريض');
      return ok;
    },
  },
  {
    method: 'POST',
    path: '/operations/:id/checklist',
    handler: ({ params, body }): OperationDetail => {
      const op = getCase(params.id);
      const { labels = [] } = readBody<{ labels: string[] }>(body);
      labels.forEach((label) =>
        op.checklist.push({
          id: newId('chk'),
          label,
          sortOrder: op.checklist.length,
          doneAt: null,
          doneByName: null,
        })
      );
      return op;
    },
  },
  {
    method: 'PATCH',
    path: '/operations/:id/checklist/:itemId',
    handler: ({ params, body }): OperationDetail => {
      const op = getCase(params.id);
      const item = op.checklist.find((i) => i.id === params.itemId);
      if (!item) throw mockError(404, 'البند غير موجود');
      const { isDone } = readBody<{ isDone: boolean }>(body);
      item.doneAt = isDone ? now() : null;
      item.doneByName = isDone ? actorName() : null;
      return op;
    },
  },
  {
    method: 'DELETE',
    path: '/operations/:id/checklist/:itemId',
    handler: ({ params }): OperationDetail => {
      const op = getCase(params.id);
      op.checklist = op.checklist.filter((i) => i.id !== params.itemId);
      return op;
    },
  },
  {
    method: 'POST',
    path: '/operations/:id/payments',
    handler: ({ params, body }): OperationDetail => {
      const op = getCase(params.id);
      const data = readBody<AddOperationPaymentBody>(body);
      const amount = data.amount ?? '0';
      op.payments.push({
        id: newId('pay'),
        amount,
        method: data.method ?? null,
        note: data.note ?? null,
        paidAt: data.paidAt ?? now(),
      });
      op.paidTotal = String(Number(op.paidTotal) + Number(amount));
      addEvent(
        op,
        'PAYMENT_ADDED',
        `تم تسجيل دفعة ${amount} ج.م (${data.method ? METHOD_LABEL[data.method] : 'بدون طريقة'})`
      );
      return op;
    },
  },
  {
    method: 'POST',
    path: '/operations/:id/attachments',
    handler: ({ params, body }): OperationDetail => {
      const op = getCase(params.id);
      const { file } = readBody<{ file: UploadFile }>(body);
      const name = file?.name ?? 'ملف.pdf';
      const type = file?.type ?? 'application/pdf';
      const attachment: Attachment = {
        id: newId('att'),
        fileName: name,
        contentType: type,
        size: 512_000,
        kind: type.startsWith('image/') ? 'image' : type === 'application/pdf' ? 'pdf' : 'document',
        url: file?.uri ?? placeholderFile(name),
        createdAt: now(),
      };
      op.attachments.push(attachment);
      return op;
    },
  },
  {
    method: 'DELETE',
    path: '/operations/:id/attachments/:attachmentId',
    handler: ({ params }): SuccessResponse => {
      const op = getCase(params.id);
      op.attachments = op.attachments.filter((a) => a.id !== params.attachmentId);
      return ok;
    },
  },
];

export default routes;
