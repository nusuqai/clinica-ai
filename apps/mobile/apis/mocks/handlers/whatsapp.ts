/** Dummy-data routes for the whatsapp feature. TEMPORARY — see apis/mocks/router.ts. */
import { AppointmentTemplatePurpose } from '@/apis/@types/common';
import { SuccessResponse } from '@/apis/@types/general';
import {
  APPOINTMENT_TEMPLATE_PURPOSES,
  AppointmentTemplate,
  ApprovedTemplate,
  CreateWhatsappNumberBody,
  HistorySync,
  MemberWhatsappLink,
  PairingCodeResponse,
  PlaceholderToken,
  SaveAppointmentTemplateBody,
  WhatsappAutomation,
  WhatsappConnectionState,
  WhatsappNumber,
} from '@/apis/services/whatsapp/types';
import { MockRoute, mockError } from '../router';
import { BRANCHES, CLINIC } from '../seed';
import { at, minutesAgo, newId, ok, readBody } from '../utils';

// Automation ----------------------------------------------------------------

const PLACEHOLDERS: PlaceholderToken[] = [
  { token: '{{patient_name}}', label: 'اسم المريض' },
  { token: '{{doctor_name}}', label: 'اسم الطبيب' },
  { token: '{{appointment_date}}', label: 'تاريخ الموعد' },
  { token: '{{appointment_time}}', label: 'وقت الموعد' },
  { token: '{{service_name}}', label: 'الخدمة' },
  { token: '{{branch_name}}', label: 'الفرع' },
  { token: '{{clinic_name}}', label: 'اسم العيادة' },
  { token: '{{feedback_link}}', label: 'رابط التقييم' },
];

const APPROVED_TEMPLATES: ApprovedTemplate[] = [
  {
    name: 'appointment_reminder_ar',
    languageCode: 'ar',
    headerText: 'تذكير بموعدك',
    bodyText:
      'أهلًا {{1}}، نذكرك بموعدك مع {{2}} يوم {{3}} الساعة {{4}} في {{5}}. للتأكيد رد بـ "تأكيد" وللإلغاء رد بـ "إلغاء".',
    footerText: 'عيادات نور الحياة',
    variableCount: 5,
  },
  {
    name: 'visit_feedback_ar',
    languageCode: 'ar',
    headerText: null,
    bodyText: 'شكرًا لزيارتك يا {{1}}! يسعدنا تقييمك لتجربتك مع {{2}} من خلال الرابط: {{3}}',
    footerText: null,
    variableCount: 3,
  },
  {
    name: 'followup_reminder_ar',
    languageCode: 'ar',
    headerText: 'موعد المتابعة',
    bodyText:
      'أهلًا {{1}}، حان موعد متابعة {{2}}. تقدر تحجز موعدك الجاي مع {{3}} بالرد على الرسالة.',
    footerText: 'عيادات نور الحياة',
    variableCount: 3,
  },
  {
    name: 'operation_reminder_ar',
    languageCode: 'ar',
    headerText: 'تذكير بموعد العملية',
    bodyText:
      'أهلًا {{1}}، موعد عملية {{2}} يوم {{3}} الساعة {{4}}. برجاء الصيام 8 ساعات قبل الموعد وإحضار التحاليل.',
    footerText: null,
    variableCount: 4,
  },
  {
    name: 'operation_followup_ar',
    languageCode: 'ar',
    headerText: null,
    bodyText: 'أهلًا {{1}}، نتمنى لك الشفاء العاجل بعد {{2}}. هل تشعر بأي ألم أو أعراض غير طبيعية؟',
    footerText: 'عيادات نور الحياة',
    variableCount: 2,
  },
];

/** OPERATION_FOLLOWUP is left out so the "not configured" state shows. */
let templates: AppointmentTemplate[] = [
  {
    id: 'tpl-1',
    purpose: 'CONFIRM_REMINDER',
    templateName: 'appointment_reminder_ar',
    languageCode: 'ar',
    variableMap: [
      '{{patient_name}}',
      '{{doctor_name}}',
      '{{appointment_date}}',
      '{{appointment_time}}',
      '{{branch_name}}',
    ],
    bodyText: APPROVED_TEMPLATES[0].bodyText,
    headerText: APPROVED_TEMPLATES[0].headerText,
    footerText: APPROVED_TEMPLATES[0].footerText,
    enabled: true,
    leadMinutes: 24 * 60,
    delayMinutes: 0,
  },
  {
    id: 'tpl-2',
    purpose: 'FEEDBACK_REQUEST',
    templateName: null,
    languageCode: null,
    variableMap: [],
    bodyText:
      'شكرًا لزيارتك يا {{patient_name}}\nيسعدنا نعرف رأيك في زيارتك لـ {{doctor_name}} في {{clinic_name}}:\n{{feedback_link}}',
    headerText: null,
    footerText: null,
    enabled: true,
    leadMinutes: 0,
    delayMinutes: 120,
  },
  {
    id: 'tpl-3',
    purpose: 'FOLLOWUP_REMINDER',
    templateName: null,
    languageCode: null,
    variableMap: [],
    bodyText:
      'أهلًا {{patient_name}}، حان موعد متابعة {{service_name}} مع {{doctor_name}}. تحب نحجز لك موعد في {{branch_name}}؟',
    headerText: null,
    footerText: null,
    enabled: false,
    leadMinutes: 0,
    delayMinutes: 14 * 24 * 60,
  },
  {
    id: 'tpl-4',
    purpose: 'OPERATION_REMINDER',
    templateName: 'operation_reminder_ar',
    languageCode: 'ar',
    variableMap: [
      '{{patient_name}}',
      '{{service_name}}',
      '{{appointment_date}}',
      '{{appointment_time}}',
    ],
    bodyText: APPROVED_TEMPLATES[3].bodyText,
    headerText: APPROVED_TEMPLATES[3].headerText,
    footerText: APPROVED_TEMPLATES[3].footerText,
    enabled: true,
    leadMinutes: 48 * 60,
    delayMinutes: 0,
  },
];

const parsePurpose = (value: string): AppointmentTemplatePurpose => {
  const purpose = APPOINTMENT_TEMPLATE_PURPOSES.find((p) => p === value);
  if (!purpose) throw mockError(404, 'نوع الرسالة غير معروف');
  return purpose;
};

// Numbers -------------------------------------------------------------------

/** A tiny valid PNG standing in for the WhatsApp QR code. */
const QR_CODE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

/** Polls of `/connection` before a pending number connects. */
const POLLS_TO_CONNECT = 4;
const connectionPolls = new Map<string, number>();

const branchName = (id: string | null) => BRANCHES.find((b) => b.id === id)?.name ?? null;

let numbers: WhatsappNumber[] = [
  {
    id: 'wa-1',
    provider: 'META_CLOUD',
    isPrimary: true,
    branchId: null,
    branchName: null,
    phone: `+${CLINIC.whatsappNumber}`,
    status: 'CONNECTED',
    unlinkedAt: null,
    historySync: null,
  },
  {
    id: 'wa-2',
    provider: 'EVOLUTION',
    isPrimary: false,
    branchId: 'br-2',
    branchName: branchName('br-2'),
    phone: '+201098765432',
    status: 'CONNECTED',
    unlinkedAt: null,
    historySync: {
      status: 'RUNNING',
      totalChats: 240,
      nextIndex: 72,
      messagesImported: 3140,
      error: null,
      startedAt: minutesAgo(18),
      finishedAt: null,
    },
  },
  {
    id: 'wa-3',
    provider: 'EVOLUTION',
    isPrimary: false,
    branchId: 'br-3',
    branchName: branchName('br-3'),
    phone: '+201155550123',
    status: 'DISCONNECTED',
    unlinkedAt: null,
    historySync: {
      status: 'FAILED',
      totalChats: 130,
      nextIndex: 41,
      messagesImported: 1620,
      error: 'انقطع اتصال الرقم أثناء الاستيراد',
      startedAt: at(-3, 14),
      finishedAt: at(-3, 14, 25),
    },
  },
];

const getNumber = (id: string) => {
  const number = numbers.find((n) => n.id === id);
  if (!number) throw mockError(404, 'الرقم غير موجود');
  return number;
};

const startPending = (number: WhatsappNumber) => {
  number.status = 'PENDING';
  number.unlinkedAt = null;
  connectionPolls.set(number.id, 0);
};

const randomPhone = () => `+2010${String(Math.floor(10000000 + Math.random() * 89999999))}`;

/** Each poll of a running sync imports another batch of chats. */
const advanceSync = (sync: HistorySync) => {
  if (sync.status !== 'RUNNING') return;
  const step = Math.max(10, Math.round(sync.totalChats / 8));
  sync.nextIndex = Math.min(sync.totalChats, sync.nextIndex + step);
  sync.messagesImported += step * 37;
  if (sync.nextIndex >= sync.totalChats) {
    sync.status = 'COMPLETED';
    sync.finishedAt = new Date().toISOString();
  }
};

const requireSync = (number: WhatsappNumber) => {
  if (!number.historySync) throw mockError(400, 'لا يوجد استيراد لهذا الرقم');
  return number.historySync;
};

// My WhatsApp ---------------------------------------------------------------

const LINK_POLLS = 3;
const myLink: MemberWhatsappLink & { polls: number } = {
  phone: null,
  verifiedAt: null,
  linkCode: null,
  linkCodeExpiresAt: null,
  clinicNumber: CLINIC.whatsappNumber,
  polls: 0,
};

const myLinkResponse = (): MemberWhatsappLink => ({
  phone: myLink.phone,
  verifiedAt: myLink.verifiedAt,
  linkCode: myLink.linkCode,
  linkCodeExpiresAt: myLink.linkCodeExpiresAt,
  clinicNumber: myLink.clinicNumber,
});

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode = (length: number) =>
  Array.from(
    { length },
    () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
  ).join('');

const routes: MockRoute[] = [
  // Automation
  {
    method: 'GET',
    path: '/whatsapp/automation',
    handler: (): WhatsappAutomation => ({
      hasWebNumber: numbers.some((n) => n.provider === 'EVOLUTION'),
      hasOfficialNumber: numbers.some((n) => n.provider === 'META_CLOUD'),
      placeholders: PLACEHOLDERS,
      templates,
    }),
  },
  {
    method: 'GET',
    path: '/whatsapp/templates/approved',
    handler: (): ApprovedTemplate[] => APPROVED_TEMPLATES,
  },
  {
    method: 'PUT',
    path: '/whatsapp/automation/:purpose',
    handler: ({ params, body }): AppointmentTemplate => {
      const purpose = parsePurpose(params.purpose);
      const input = readBody<Omit<SaveAppointmentTemplateBody, 'purpose'>>(body);
      const approved = input.templateName
        ? APPROVED_TEMPLATES.find((t) => t.name === input.templateName)
        : undefined;
      const existing = templates.find((t) => t.purpose === purpose);
      const saved: AppointmentTemplate = {
        id: existing?.id ?? newId('tpl'),
        purpose,
        templateName: approved?.name ?? null,
        languageCode: approved ? (input.languageCode ?? approved.languageCode) : null,
        variableMap: approved ? (input.variableMap ?? []) : [],
        bodyText: approved?.bodyText ?? input.bodyText ?? existing?.bodyText ?? '',
        headerText: approved?.headerText ?? null,
        footerText: approved?.footerText ?? null,
        enabled: input.enabled ?? existing?.enabled ?? true,
        leadMinutes: input.leadMinutes ?? existing?.leadMinutes ?? 0,
        delayMinutes: input.delayMinutes ?? existing?.delayMinutes ?? 0,
      };
      templates = existing
        ? templates.map((t) => (t.purpose === purpose ? saved : t))
        : [...templates, saved];
      return saved;
    },
  },
  {
    method: 'DELETE',
    path: '/whatsapp/automation/:purpose',
    handler: ({ params }): SuccessResponse => {
      const purpose = parsePurpose(params.purpose);
      templates = templates.filter((t) => t.purpose !== purpose);
      return ok;
    },
  },

  // Numbers
  {
    method: 'GET',
    path: '/whatsapp/numbers',
    handler: (): WhatsappNumber[] => numbers,
  },
  {
    method: 'POST',
    path: '/whatsapp/numbers',
    handler: ({ body }): WhatsappNumber => {
      const { branchId } = readBody<CreateWhatsappNumberBody>(body);
      const created: WhatsappNumber = {
        id: newId('wa'),
        provider: 'EVOLUTION',
        isPrimary: false,
        branchId: branchId ?? null,
        branchName: branchName(branchId ?? null),
        phone: null,
        status: 'PENDING',
        unlinkedAt: null,
        historySync: null,
      };
      numbers = [...numbers, created];
      startPending(created);
      return created;
    },
  },
  {
    method: 'POST',
    path: '/whatsapp/numbers/:id/link',
    handler: ({ params }): WhatsappNumber => {
      const number = getNumber(params.id);
      if (number.provider !== 'EVOLUTION') throw mockError(400, 'الرقم الرسمي لا يحتاج ربط');
      startPending(number);
      return number;
    },
  },
  {
    method: 'GET',
    path: '/whatsapp/numbers/:id/connection',
    handler: ({ params }): WhatsappConnectionState => {
      const number = getNumber(params.id);
      if (number.status === 'PENDING') {
        const polls = (connectionPolls.get(number.id) ?? 0) + 1;
        connectionPolls.set(number.id, polls);
        if (polls > POLLS_TO_CONNECT) {
          number.status = 'CONNECTED';
          number.phone = number.phone ?? randomPhone();
          connectionPolls.delete(number.id);
        }
      }
      return {
        status: number.status,
        phone: number.status === 'CONNECTED' ? number.phone : null,
        qrCode: number.status === 'PENDING' ? QR_CODE : null,
      };
    },
  },
  {
    method: 'POST',
    path: '/whatsapp/numbers/:id/pairing-code',
    handler: ({ params }): PairingCodeResponse => {
      getNumber(params.id);
      return { code: randomCode(8) };
    },
  },
  {
    method: 'PATCH',
    path: '/whatsapp/numbers/:id/primary',
    handler: ({ params }): WhatsappNumber => {
      const number = getNumber(params.id);
      numbers.forEach((n) => (n.isPrimary = n.id === number.id));
      return number;
    },
  },
  {
    method: 'POST',
    path: '/whatsapp/numbers/:id/unlink',
    handler: ({ params }): WhatsappNumber => {
      const number = getNumber(params.id);
      number.status = 'UNLINKED';
      number.unlinkedAt = new Date().toISOString();
      if (number.historySync?.status === 'RUNNING') number.historySync.status = 'STOPPED';
      connectionPolls.delete(number.id);
      return number;
    },
  },
  {
    method: 'DELETE',
    path: '/whatsapp/numbers/:id',
    handler: ({ params }): SuccessResponse => {
      const number = getNumber(params.id);
      numbers = numbers.filter((n) => n.id !== number.id);
      if (number.isPrimary && numbers.length) numbers[0].isPrimary = true;
      return ok;
    },
  },

  // History sync
  {
    method: 'GET',
    path: '/whatsapp/numbers/:id/history-sync',
    handler: ({ params }): HistorySync | null => {
      const number = getNumber(params.id);
      if (!number.historySync) return null;
      advanceSync(number.historySync);
      return { ...number.historySync };
    },
  },
  {
    method: 'POST',
    path: '/whatsapp/numbers/:id/history-sync/start',
    handler: ({ params }): HistorySync => {
      const number = getNumber(params.id);
      if (number.status !== 'CONNECTED') throw mockError(400, 'الرقم غير متصل');
      number.historySync = {
        status: 'RUNNING',
        totalChats: 180,
        nextIndex: 0,
        messagesImported: 0,
        error: null,
        startedAt: new Date().toISOString(),
        finishedAt: null,
      };
      return { ...number.historySync };
    },
  },
  {
    method: 'POST',
    path: '/whatsapp/numbers/:id/history-sync/stop',
    handler: ({ params }): HistorySync => {
      const sync = requireSync(getNumber(params.id));
      if (sync.status === 'RUNNING') sync.status = 'STOPPED';
      return { ...sync };
    },
  },
  {
    method: 'POST',
    path: '/whatsapp/numbers/:id/history-sync/resume',
    handler: ({ params }): HistorySync => {
      const sync = requireSync(getNumber(params.id));
      if (sync.status !== 'COMPLETED') {
        sync.status = 'RUNNING';
        sync.error = null;
        sync.finishedAt = null;
      }
      return { ...sync };
    },
  },

  // My WhatsApp
  {
    method: 'GET',
    path: '/me/whatsapp',
    handler: (): MemberWhatsappLink => {
      const hasLiveCode =
        !!myLink.linkCode &&
        !!myLink.linkCodeExpiresAt &&
        new Date(myLink.linkCodeExpiresAt).getTime() > Date.now();
      if (hasLiveCode) {
        myLink.polls += 1;
        if (myLink.polls >= LINK_POLLS) {
          myLink.phone = '+201001112233';
          myLink.verifiedAt = new Date().toISOString();
          myLink.linkCode = null;
          myLink.linkCodeExpiresAt = null;
          myLink.polls = 0;
        }
      }
      return myLinkResponse();
    },
  },
  {
    method: 'POST',
    path: '/me/whatsapp/link-code',
    handler: (): MemberWhatsappLink => {
      myLink.linkCode = `LINK-${randomCode(6)}`;
      myLink.linkCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      myLink.polls = 0;
      return myLinkResponse();
    },
  },
  {
    method: 'DELETE',
    path: '/me/whatsapp',
    handler: (): SuccessResponse => {
      myLink.phone = null;
      myLink.verifiedAt = null;
      myLink.linkCode = null;
      myLink.linkCodeExpiresAt = null;
      myLink.polls = 0;
      return ok;
    },
  },
];

export default routes;
