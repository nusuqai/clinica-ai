/** Dummy data for the doctors feature. TEMPORARY — see apis/mocks/router.ts. */
import dayjs from 'dayjs';
import { DayOfWeek, DoctorSex, DoctorTitle, Money } from '@/apis/@types/common';
import { AvailabilityRule } from '@/apis/services/doctors/types';
import { BRANCHES, MEMBERS } from '../seed';
import { day, placeholderImage } from '../utils';

/** Profile fields the shared seed does not carry (nullable, editable). */
export interface DoctorProfile {
  title: DoctorTitle | null;
  sex: DoctorSex | null;
  specialtyId: string | null;
  phone: string | null;
  avatarUrl: string | null;
  qualifications: string | null;
  expertiseAreas: string | null;
  bio: string | null;
  yearsOfExperience: number | null;
  requiresAdvanceBooking: boolean;
  acceptsChildren: boolean;
}

/** Seed-doctor extras, keyed by doctor id. Title/sex/... fall back to the seed when absent. */
export const DOCTOR_EXTRAS: Record<string, Partial<DoctorProfile>> = {
  'doc-1': {
    avatarUrl: placeholderImage('doc-1', 240, 240),
    qualifications: 'دكتوراه تقويم الأسنان - جامعة القاهرة\nزمالة الكلية الملكية للجراحين بإدنبرة',
    expertiseAreas: 'تقويم الأسنان، زراعة الأسنان، ابتسامة هوليود',
    requiresAdvanceBooking: true,
    acceptsChildren: true,
  },
  'doc-2': {
    avatarUrl: placeholderImage('doc-2', 240, 240),
    qualifications: 'ماجستير الأمراض الجلدية - جامعة عين شمس',
    expertiseAreas: 'الليزر، علاج حب الشباب، التقشير الكيميائي',
    requiresAdvanceBooking: false,
    acceptsChildren: false,
  },
  'doc-3': {
    avatarUrl: null,
    qualifications: 'بكالوريوس طب الفم والأسنان - جامعة الإسكندرية',
    expertiseAreas: null,
    requiresAdvanceBooking: false,
    acceptsChildren: true,
  },
  'doc-4': {
    avatarUrl: placeholderImage('doc-4', 240, 240),
    qualifications: 'ماجستير العلاج الطبيعي للإصابات الرياضية - جامعة القاهرة',
    expertiseAreas: 'إصابات الملاعب، آلام الظهر والرقبة، التأهيل بعد العمليات',
    requiresAdvanceBooking: false,
    acceptsChildren: true,
  },
  'doc-5': {
    avatarUrl: placeholderImage('doc-5', 240, 240),
    qualifications: 'دكتوراه جراحة التجميل - جامعة عين شمس\nعضو الجمعية الدولية لجراحي التجميل',
    expertiseAreas: 'تجميل الأنف، شفط الدهون، حقن البوتوكس والفيلر',
    requiresAdvanceBooking: true,
    acceptsChildren: false,
  },
  'doc-6': {
    avatarUrl: null,
    qualifications: null,
    expertiseAreas: 'التغذية العلاجية لمرضى السكري، إنقاص الوزن',
    bio: null,
    requiresAdvanceBooking: false,
    acceptsChildren: true,
  },
};

/** Linked staff profile (ClinicMember.profileId) for doctors who can sign in. */
export const doctorProfileId = (doctorId: string) =>
  MEMBERS.find((m) => m.doctorId === doctorId)?.profileId ?? null;

/** Per-doctor price / duration overrides on the services they provide. */
export const SERVICE_OVERRIDES: Record<
  string,
  Record<string, { price: Money | null; durationMin: number | null }>
> = {
  'doc-1': {
    'svc-1': { price: '400', durationMin: null },
    'svc-5': { price: '15000', durationMin: 120 },
  },
  'doc-2': { 'svc-7': { price: null, durationMin: 30 } },
  'doc-5': { 'svc-7': { price: '1200', durationMin: null } },
  'doc-6': { 'svc-12': { price: '250', durationMin: 45 } },
};

// ---- availability rules -----------------------------------------------------

const WEEKDAYS: DayOfWeek[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
/** The weekday of `date` ("YYYY-MM-DD"). */
export const weekdayOf = (date: string): DayOfWeek => WEEKDAYS[dayjs(date).day()];
/** The weekday `offset` days from today, so rules always line up with "today". */
const wd = (offset: number) => weekdayOf(day(offset));

export const branchName = (id: string | null) =>
  id ? (BRANCHES.find((b) => b.id === id)?.name ?? null) : null;

type RuleSeed = Pick<
  AvailabilityRule,
  'doctorId' | 'branchId' | 'dayOfWeek' | 'startTime' | 'endTime' | 'mode'
> &
  Partial<AvailabilityRule>;

const rule = (index: number, seed: RuleSeed): AvailabilityRule => ({
  id: `rule-${index + 1}`,
  branchName: branchName(seed.branchId),
  slotDurationMin: 30,
  estimatedDurationMin: null,
  capType: 'NONE',
  dailyCap: null,
  dailyCapMinutes: null,
  isActive: true,
  referralOnly: false,
  note: null,
  generatedUntil: day(45),
  serviceIds: [],
  ...seed,
});

export const RULES: AvailabilityRule[] = (
  [
    // doc-1: slot days, an arrival-based evening today, a referral-only day and a paused rule.
    {
      doctorId: 'doc-1',
      branchId: 'br-1',
      dayOfWeek: wd(1),
      startTime: '10:00',
      endTime: '14:00',
      mode: 'SLOT_BASED',
      slotDurationMin: 20,
    },
    {
      doctorId: 'doc-1',
      branchId: 'br-2',
      dayOfWeek: wd(2),
      startTime: '16:00',
      endTime: '21:00',
      mode: 'SLOT_BASED',
      slotDurationMin: 30,
      serviceIds: ['svc-1', 'svc-2'],
      generatedUntil: day(12),
      note: 'كشف وتنظيف فقط في فرع المعادي',
    },
    {
      doctorId: 'doc-1',
      branchId: 'br-1',
      dayOfWeek: wd(4),
      startTime: '18:00',
      endTime: '21:00',
      mode: 'SLOT_BASED',
      slotDurationMin: 30,
      referralOnly: true,
      note: 'حالات التحويل من أطباء آخرين فقط',
    },
    {
      doctorId: 'doc-1',
      branchId: 'br-2',
      dayOfWeek: wd(0),
      startTime: '17:00',
      endTime: '21:00',
      mode: 'ARRIVAL_BASED',
      slotDurationMin: 15,
      estimatedDurationMin: 15,
      capType: 'MINUTES',
      dailyCapMinutes: 240,
      note: 'الكشف بأسبقية الحضور',
    },
    {
      doctorId: 'doc-1',
      branchId: 'br-2',
      dayOfWeek: wd(5),
      startTime: '12:00',
      endTime: '16:00',
      mode: 'SLOT_BASED',
      isActive: false,
      generatedUntil: null,
    },
    // doc-2
    {
      doctorId: 'doc-2',
      branchId: 'br-1',
      dayOfWeek: wd(0),
      startTime: '11:00',
      endTime: '17:00',
      mode: 'SLOT_BASED',
      slotDurationMin: 30,
    },
    {
      doctorId: 'doc-2',
      branchId: 'br-3',
      dayOfWeek: wd(3),
      startTime: '14:00',
      endTime: '20:00',
      mode: 'SLOT_BASED',
      slotDurationMin: 45,
      serviceIds: ['svc-7'],
      note: 'جلسات الليزر فقط',
    },
    {
      doctorId: 'doc-2',
      branchId: 'br-3',
      dayOfWeek: wd(5),
      startTime: '10:00',
      endTime: '13:00',
      mode: 'SLOT_BASED',
      slotDurationMin: 20,
      generatedUntil: day(20),
    },
    // doc-3
    {
      doctorId: 'doc-3',
      branchId: 'br-2',
      dayOfWeek: wd(1),
      startTime: '09:00',
      endTime: '15:00',
      mode: 'SLOT_BASED',
      slotDurationMin: 30,
    },
    {
      doctorId: 'doc-3',
      branchId: 'br-2',
      dayOfWeek: wd(4),
      startTime: '15:00',
      endTime: '21:00',
      mode: 'SLOT_BASED',
      slotDurationMin: 40,
      serviceIds: ['svc-3'],
    },
    // doc-4: order-based with a patients cap.
    {
      doctorId: 'doc-4',
      branchId: 'br-1',
      dayOfWeek: wd(0),
      startTime: '09:00',
      endTime: '15:00',
      mode: 'ORDER_BASED',
      slotDurationMin: 20,
      estimatedDurationMin: 20,
      capType: 'PATIENTS',
      dailyCap: 12,
    },
    {
      doctorId: 'doc-4',
      branchId: 'br-1',
      dayOfWeek: wd(2),
      startTime: '16:00',
      endTime: '21:00',
      mode: 'ORDER_BASED',
      slotDurationMin: 25,
      estimatedDurationMin: 25,
      capType: 'PATIENTS',
      dailyCap: 10,
    },
    {
      doctorId: 'doc-4',
      branchId: 'br-1',
      dayOfWeek: wd(5),
      startTime: '10:00',
      endTime: '14:00',
      mode: 'ORDER_BASED',
      slotDurationMin: 20,
      estimatedDurationMin: 20,
      capType: 'NONE',
      note: 'جلسات التأهيل بعد العمليات',
    },
    // doc-5
    {
      doctorId: 'doc-5',
      branchId: 'br-3',
      dayOfWeek: wd(1),
      startTime: '12:00',
      endTime: '18:00',
      mode: 'SLOT_BASED',
      slotDurationMin: 60,
    },
    {
      doctorId: 'doc-5',
      branchId: 'br-3',
      dayOfWeek: wd(3),
      startTime: '10:00',
      endTime: '14:00',
      mode: 'SLOT_BASED',
      slotDurationMin: 30,
      serviceIds: ['svc-7', 'svc-9'],
      note: 'جلسات الليزر والحقن',
    },
    // doc-6: day-only bookings.
    {
      doctorId: 'doc-6',
      branchId: 'br-2',
      dayOfWeek: wd(1),
      startTime: '10:00',
      endTime: '16:00',
      mode: 'DAY_ONLY',
      capType: 'PATIENTS',
      dailyCap: 8,
    },
    {
      doctorId: 'doc-6',
      branchId: null,
      dayOfWeek: wd(4),
      startTime: '12:00',
      endTime: '18:00',
      mode: 'DAY_ONLY',
      capType: 'PATIENTS',
      dailyCap: 6,
      generatedUntil: day(14),
    },
  ] as RuleSeed[]
).map((seed, index) => rule(index, seed));
