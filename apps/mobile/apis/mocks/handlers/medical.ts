/** Dummy-data routes for the medical feature. TEMPORARY — see apis/mocks/router.ts. */
import dayjs from 'dayjs';
import { Attachment, HealthAnswerSource } from '@/apis/@types/common';
import {
  CreateTreatmentRecordBody,
  HealthAnswer,
  HealthProfileSection,
  HealthQuestion,
  PatientHealthProfile,
  PatientTreatmentTimeline,
  SaveHealthProfileBody,
  TreatmentRecord,
  TreatmentRecordBody,
} from '@/apis/services/medical/types';
import { HEALTH_SECTIONS, QuestionTemplate, RECORD_TEMPLATES } from '../data/medical';
import { MockRoute, mockError } from '../router';
import { APPOINTMENTS, PATIENTS, SeedAppointment, findDoctor, findPatient } from '../seed';
import { isMockDoctor, mockDoctorId, mockUser } from '../session';
import { newId, placeholderFile, placeholderImage, readBody } from '../utils';

/* ─── Treatment records ───────────────────────────────────────────────────── */

const seedIndex = (id: string) => Number(id.replace(/\D/g, '')) || 0;

const recordAttachments = (key: string, n: number): Attachment[] =>
  n % 3 === 0
    ? [
        {
          id: `${key}-att-1`,
          fileName: 'صورة-الحالة.jpg',
          contentType: 'image/jpeg',
          size: 512_000,
          kind: 'image',
          url: placeholderImage(`${key}-record`),
          createdAt: dayjs().subtract(n, 'day').toISOString(),
        },
        ...(n % 6 === 0
          ? [
              {
                id: `${key}-att-2`,
                fileName: 'نتيجة-التحاليل.pdf',
                contentType: 'application/pdf',
                size: 980_000,
                kind: 'pdf' as const,
                url: placeholderFile('نتيجة-التحاليل.pdf'),
                createdAt: dayjs().subtract(n, 'day').toISOString(),
              },
            ]
          : []),
      ]
    : [];

function fromTemplate(
  id: string,
  patientId: string,
  doctorId: string,
  branchId: string | null,
  appointmentId: string | null,
  visitDate: string,
  variant: number
): TreatmentRecord {
  const templates = RECORD_TEMPLATES[doctorId] ?? RECORD_TEMPLATES['doc-1'];
  const t = templates[variant % templates.length];
  return {
    id,
    patientId,
    doctorId,
    doctorName: findDoctor(doctorId).fullName,
    branchId,
    appointmentId,
    visitDate,
    chiefComplaint: t.chiefComplaint,
    diagnosis: t.diagnosis,
    clinicalNotes: t.clinicalNotes,
    followUpDate:
      t.followUpDays === null
        ? null
        : dayjs(visitDate).add(t.followUpDays, 'day').format('YYYY-MM-DD'),
    procedures: t.procedures.map((p, k) => ({ id: `${id}-proc-${k + 1}`, ...p })),
    prescriptions: t.prescriptions.map((p, k) => ({ id: `${id}-rx-${k + 1}`, ...p })),
    attachments: recordAttachments(id, variant),
    revisionsCount: variant % 4 === 1 ? 2 : variant % 5 === 0 ? 1 : 0,
    createdAt: dayjs(`${visitDate}T20:00`).toISOString(),
  };
}

let records: TreatmentRecord[] | null = null;

/** Built on first use: completed seed visits (every 4th left without a record) + older history. */
function allRecords(): TreatmentRecord[] {
  if (records) return records;
  const completed = APPOINTMENTS.filter((a) => a.status === 'COMPLETED').sort(
    (a, b) => seedIndex(a.id) - seedIndex(b.id)
  );
  const fromVisits = completed
    .filter((_, k) => k % 4 !== 3)
    .map((a: SeedAppointment) =>
      fromTemplate(`tr-${a.id}`, a.patientId, a.doctorId, a.branchId, a.id, a.date, seedIndex(a.id))
    );
  // Older visits from before the current schedule, for the first 12 patients.
  const history = PATIENTS.slice(0, 12).flatMap((p, k) => {
    const doctorIds = ['doc-1', 'doc-2', 'doc-3', 'doc-4', 'doc-5'];
    const count = k % 3 === 0 ? 2 : 1;
    return Array.from({ length: count }, (_, j) => {
      const doctorId = doctorIds[(k + j) % doctorIds.length];
      const visitDate = dayjs()
        .subtract(30 + k * 11 + j * 47, 'day')
        .format('YYYY-MM-DD');
      return fromTemplate(
        `tr-h-${k + 1}-${j + 1}`,
        p.id,
        doctorId,
        findDoctor(doctorId).branchIds[0],
        null,
        visitDate,
        k + j + 1
      );
    });
  });
  records = [...fromVisits, ...history];
  return records;
}

const scoped = (list: TreatmentRecord[]) =>
  isMockDoctor() ? list.filter((r) => r.doctorId === mockDoctorId()) : list;

const getRecord = (id: string) => {
  const record = allRecords().find((r) => r.id === id);
  if (!record) throw mockError(404, 'السجل الطبي غير موجود');
  return record;
};

function applyBody(record: TreatmentRecord, body: Partial<TreatmentRecordBody>) {
  record.visitDate = body.visitDate ?? record.visitDate;
  if (body.followUpDate !== undefined) record.followUpDate = body.followUpDate || null;
  if (body.chiefComplaint !== undefined) record.chiefComplaint = body.chiefComplaint || null;
  if (body.diagnosis !== undefined) record.diagnosis = body.diagnosis || null;
  if (body.clinicalNotes !== undefined) record.clinicalNotes = body.clinicalNotes || null;
  if (body.procedures)
    record.procedures = body.procedures.map((p) => ({
      id: newId('proc'),
      kind: p.kind,
      name: p.name,
      note: p.note ?? null,
      cost: p.cost === null || p.cost === undefined ? null : String(p.cost),
    }));
  if (body.prescriptions)
    record.prescriptions = body.prescriptions.map((p) => ({
      id: newId('rx'),
      drugName: p.drugName,
      dose: p.dose ?? null,
      frequency: p.frequency ?? null,
      durationDays: p.durationDays ?? null,
      instructions: p.instructions ?? null,
    }));
}

/* ─── Health profile ──────────────────────────────────────────────────────── */

interface StoredAnswer {
  value: string | number | boolean | null;
  optionId: string | null;
  source: HealthAnswerSource;
  updatedByName: string | null;
  updatedAt: string;
}

const QUESTIONS: QuestionTemplate[] = HEALTH_SECTIONS.flatMap((s) => s.questions);
const optionId = (questionId: string, k: number) => `${questionId}-opt-${k + 1}`;
const answers = new Map<string, Record<string, StoredAnswer>>();

function seedAnswers(patientId: string): Record<string, StoredAnswer> {
  const p = Math.max(0, seedIndex(patientId) - 1);
  const out: Record<string, StoredAnswer> = {};
  if (p % 5 === 4) return out; // an empty profile
  const patient = findPatient(patientId);
  const patientSource: HealthAnswerSource =
    p % 3 === 2 ? 'AGENT' : p % 2 === 0 ? 'PATIENT' : 'STAFF';
  const byName = (source: HealthAnswerSource) =>
    source === 'PATIENT' ? patient.fullName : source === 'STAFF' ? 'رحاب عادل' : null;
  const set = (
    id: string,
    value: StoredAnswer['value'],
    option?: number,
    source: HealthAnswerSource = patientSource
  ) => {
    out[id] = {
      value: option === undefined ? value : null,
      optionId: option === undefined ? null : optionId(id, option),
      source,
      updatedByName: byName(source),
      updatedAt: dayjs()
        .subtract(p + 2, 'day')
        .toISOString(),
    };
  };

  set('hq-weight', 58 + ((p * 7) % 40));
  if (p % 3 !== 2) set('hq-height', 155 + ((p * 3) % 30));
  if (p % 4 !== 3) set('hq-blood', null, p % 9);
  set('hq-smoker', p % 4 === 0);
  if (p % 4 === 0 && p % 8 === 0) set('hq-smoker-count', 10);

  set('hq-chronic', p % 3 === 1);
  if (p % 3 === 1 && p % 2 === 0) set('hq-chronic-list', 'سكر من النوع الثاني وضغط مرتفع');
  set('hq-pressure', null, p % 4);
  set('hq-surgery', p % 6 === 0);
  if (p % 6 === 0) set('hq-surgery-list', 'استئصال الزائدة الدودية سنة 2018');

  if (p % 7 !== 6) set('hq-allergy', p % 4 === 1);
  if (p % 8 === 1) set('hq-allergy-list', 'حساسية من البنسلين');
  if (p % 3 === 0) set('hq-meds', 'جلوكوفاج 500 مجم مرتين يوميًا');
  if (p % 10 === 3) {
    set('hq-pregnant', true);
    set('hq-pregnant-month', 4);
  }

  set('hq-anxiety', null, p % 3, 'STAFF');
  if (p % 2 === 0) set('hq-anesthesia', p % 6 === 3, undefined, 'STAFF');
  if (p % 6 === 3) {
    set('hq-anesthesia', true, undefined, 'STAFF');
    set('hq-anesthesia-note', 'يعاني من حساسية للمخدر الموضعي، استخدام بديل.', undefined, 'STAFF');
  }
  if (p % 5 === 0) set('hq-internal', 'المريض يفضل التواصل عبر واتساب.', undefined, 'STAFF');
  return out;
}

const answersOf = (patientId: string) => {
  let stored = answers.get(patientId);
  if (!stored) {
    stored = seedAnswers(patientId);
    answers.set(patientId, stored);
  }
  return stored;
};

function toAnswer(q: QuestionTemplate, stored: StoredAnswer | undefined): HealthAnswer | null {
  if (!stored) return null;
  const optionIndex = stored.optionId ? Number(stored.optionId.split('-opt-')[1]) - 1 : -1;
  return {
    value: stored.value,
    optionId: stored.optionId,
    optionLabel: optionIndex >= 0 ? (q.options?.[optionIndex] ?? null) : null,
    source: stored.source,
    updatedByName: stored.updatedByName,
    updatedAt: stored.updatedAt,
  };
}

function toQuestion(q: QuestionTemplate, stored: Record<string, StoredAnswer>): HealthQuestion {
  return {
    id: q.id,
    parentId: q.parentId ?? null,
    showWhen: q.showWhen ?? null,
    label: q.label,
    helpText: q.helpText ?? null,
    type: q.type,
    audience: q.audience ?? 'PATIENT',
    required: q.required ?? false,
    minValue: q.minValue ?? null,
    maxValue: q.maxValue ?? null,
    unit: q.unit ?? null,
    multiline: q.multiline ?? false,
    placeholder: q.placeholder ?? null,
    options: (q.options ?? []).map((label, k) => ({ id: optionId(q.id, k), label })),
    answer: toAnswer(q, stored[q.id]),
  };
}

function healthProfile(patientId: string): PatientHealthProfile {
  const patient = PATIENTS.find((p) => p.id === patientId);
  if (!patient) throw mockError(404, 'المريض غير موجود');
  const stored = answersOf(patientId);
  const sections: HealthProfileSection[] = HEALTH_SECTIONS.map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    questions: s.questions.map((q) => toQuestion(q, stored)),
  }));
  const isVisible = (q: QuestionTemplate) =>
    !q.parentId || stored[q.parentId]?.value === q.showWhen;
  const requiredUnansweredCount = QUESTIONS.filter(
    (q) =>
      q.required &&
      isVisible(q) &&
      (!stored[q.id] || (stored[q.id].value === null && !stored[q.id].optionId))
  ).length;
  const dates = Object.values(stored)
    .map((a) => a.updatedAt)
    .sort();
  return {
    patientId,
    patientName: patient.fullName,
    sections,
    requiredUnansweredCount,
    updatedAt: dates.at(-1) ?? null,
  };
}

/* ─── Routes ──────────────────────────────────────────────────────────────── */

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/patients/:id/treatment-records',
    handler: ({ params }): PatientTreatmentTimeline => {
      const list = scoped(allRecords())
        .filter((r) => r.patientId === params.id)
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
      const recorded = new Set(allRecords().map((r) => r.appointmentId));
      const visitsWithoutRecord = APPOINTMENTS.filter(
        (a) =>
          a.patientId === params.id &&
          a.status === 'COMPLETED' &&
          !recorded.has(a.id) &&
          (!isMockDoctor() || a.doctorId === mockDoctorId())
      )
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((a) => ({
          appointmentId: a.id,
          date: a.date,
          doctorName: findDoctor(a.doctorId).fullName,
        }));
      return { records: list, visitsWithoutRecord };
    },
  },
  {
    method: 'GET',
    path: '/treatment-records/:id',
    handler: ({ params }): TreatmentRecord => getRecord(params.id),
  },
  {
    method: 'GET',
    path: '/appointments/:id/treatment-record',
    handler: ({ params }): TreatmentRecord | null =>
      allRecords().find((r) => r.appointmentId === params.id) ?? null,
  },
  {
    method: 'POST',
    path: '/treatment-records',
    handler: ({ body }): TreatmentRecord => {
      const input = readBody<CreateTreatmentRecordBody>(body);
      const appointment = APPOINTMENTS.find((a) => a.id === input.appointmentId);
      const doctorId = appointment?.doctorId ?? (isMockDoctor() ? mockDoctorId() : 'doc-1');
      const record: TreatmentRecord = {
        id: newId('tr'),
        patientId: input.patientId ?? appointment?.patientId ?? 'pt-1',
        doctorId,
        doctorName: findDoctor(doctorId).fullName,
        branchId: appointment?.branchId ?? findDoctor(doctorId).branchIds[0],
        appointmentId: input.appointmentId ?? null,
        visitDate: input.visitDate ?? appointment?.date ?? dayjs().format('YYYY-MM-DD'),
        chiefComplaint: null,
        diagnosis: null,
        clinicalNotes: null,
        followUpDate: null,
        procedures: [],
        prescriptions: [],
        attachments: [],
        revisionsCount: 0,
        createdAt: new Date().toISOString(),
      };
      applyBody(record, input);
      allRecords().unshift(record);
      return record;
    },
  },
  {
    method: 'PATCH',
    path: '/treatment-records/:id',
    handler: ({ params, body }): TreatmentRecord => {
      const record = getRecord(params.id);
      applyBody(record, readBody<TreatmentRecordBody>(body));
      record.revisionsCount += 1;
      return record;
    },
  },
  {
    method: 'GET',
    path: '/patients/:id/health-profile',
    handler: ({ params }): PatientHealthProfile => healthProfile(params.id),
  },
  {
    method: 'PUT',
    path: '/patients/:id/health-profile',
    handler: ({ params, body }): PatientHealthProfile => {
      const stored = answersOf(params.id);
      const now = new Date().toISOString();
      (readBody<SaveHealthProfileBody>(body).answers ?? []).forEach((a) => {
        const value = a.value ?? null;
        const option = a.optionId ?? null;
        if ((value === null || value === '') && !option) {
          delete stored[a.questionId];
          return;
        }
        stored[a.questionId] = {
          value: option ? null : value,
          optionId: option,
          source: 'STAFF',
          updatedByName: mockUser().fullName,
          updatedAt: now,
        };
      });
      return healthProfile(params.id);
    },
  },
];

export default routes;
