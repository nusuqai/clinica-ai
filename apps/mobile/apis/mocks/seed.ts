/**
 * Shared dummy dataset — TEMPORARY, see apis/mocks/router.ts.
 * Every feature's handlers build their responses from these records so names,
 * ids and counts stay consistent across screens (a patient booked in
 * appointments is the same patient in the inbox, packages and operations).
 */
import { ClinicKind, DoctorSex, DoctorTitle, ServiceKind, StaffRole } from '@/apis/@types/common';
import { PermissionKey, ALL_PERMISSIONS, User } from '@/apis/services/auth/types';
import { at, day } from './utils';

export const CLINIC = {
  id: 'clinic-1',
  name: 'عيادات نور الحياة',
  slug: 'nour-elhayah',
  kind: 'CENTER' as ClinicKind,
  logoUrl: null,
  description: 'مركز طبي متكامل للأسنان والجلدية والتجميل في القاهرة.',
  whatsappNumber: '201001234567',
};

export interface SeedBranch {
  id: string;
  name: string;
  isMain: boolean;
  isActive: boolean;
  address: string;
}

export const BRANCHES: SeedBranch[] = [
  {
    id: 'br-1',
    name: 'فرع مدينة نصر',
    isMain: true,
    isActive: true,
    address: '12 شارع عباس العقاد، مدينة نصر، القاهرة',
  },
  {
    id: 'br-2',
    name: 'فرع المعادي',
    isMain: false,
    isActive: true,
    address: '45 شارع 9، المعادي، القاهرة',
  },
  {
    id: 'br-3',
    name: 'فرع الشيخ زايد',
    isMain: false,
    isActive: true,
    address: 'مول أركان، الشيخ زايد، الجيزة',
  },
];

export const SPECIALTIES = [
  { id: 'sp-1', name: 'طب الأسنان' },
  { id: 'sp-2', name: 'الجلدية والتجميل' },
  { id: 'sp-3', name: 'العلاج الطبيعي' },
  { id: 'sp-4', name: 'التغذية العلاجية' },
  { id: 'sp-5', name: 'جراحة التجميل' },
];

export interface SeedDoctor {
  id: string;
  fullName: string;
  title: DoctorTitle;
  sex: DoctorSex;
  specialtyId: string;
  phone: string;
  yearsOfExperience: number;
  branchIds: string[];
  isActive: boolean;
  bio: string;
}

export const DOCTORS: SeedDoctor[] = [
  {
    id: 'doc-1',
    fullName: 'د. أحمد سامي',
    title: 'CONSULTANT',
    sex: 'MALE',
    specialtyId: 'sp-1',
    phone: '+201011112222',
    yearsOfExperience: 15,
    branchIds: ['br-1', 'br-2'],
    isActive: true,
    bio: 'استشاري تقويم وزراعة الأسنان، عضو الجمعية المصرية لطب الأسنان.',
  },
  {
    id: 'doc-2',
    fullName: 'د. منى عبد الرحمن',
    title: 'SPECIALIST',
    sex: 'FEMALE',
    specialtyId: 'sp-2',
    phone: '+201022223333',
    yearsOfExperience: 9,
    branchIds: ['br-1', 'br-3'],
    isActive: true,
    bio: 'أخصائية جلدية وتجميل وليزر.',
  },
  {
    id: 'doc-3',
    fullName: 'د. كريم فؤاد',
    title: 'DOCTOR',
    sex: 'MALE',
    specialtyId: 'sp-1',
    phone: '+201033334444',
    yearsOfExperience: 5,
    branchIds: ['br-2'],
    isActive: true,
    bio: 'طبيب أسنان عام وعلاج جذور.',
  },
  {
    id: 'doc-4',
    fullName: 'د. سارة الشريف',
    title: 'SPECIALIST_THERAPIST',
    sex: 'FEMALE',
    specialtyId: 'sp-3',
    phone: '+201044445555',
    yearsOfExperience: 7,
    branchIds: ['br-1'],
    isActive: true,
    bio: 'أخصائية علاج طبيعي وتأهيل إصابات الملاعب.',
  },
  {
    id: 'doc-5',
    fullName: 'د. هشام البنا',
    title: 'CONSULTANT',
    sex: 'MALE',
    specialtyId: 'sp-5',
    phone: '+201055556666',
    yearsOfExperience: 20,
    branchIds: ['br-3'],
    isActive: true,
    bio: 'استشاري جراحة التجميل والليزر.',
  },
  {
    id: 'doc-6',
    fullName: 'د. ياسمين حسن',
    title: 'SPECIALIST',
    sex: 'FEMALE',
    specialtyId: 'sp-4',
    phone: '+201066667777',
    yearsOfExperience: 4,
    branchIds: ['br-2'],
    isActive: false,
    bio: 'أخصائية تغذية علاجية.',
  },
];

export const CATEGORIES = [
  { id: 'cat-1', name: 'الأسنان', sortOrder: 1, isActive: true },
  { id: 'cat-2', name: 'الجلدية والليزر', sortOrder: 2, isActive: true },
  { id: 'cat-3', name: 'العلاج الطبيعي', sortOrder: 3, isActive: true },
  { id: 'cat-4', name: 'التغذية', sortOrder: 4, isActive: true },
  { id: 'cat-5', name: 'العمليات', sortOrder: 5, isActive: true },
];

export interface SeedService {
  id: string;
  name: string;
  categoryId: string;
  kind: ServiceKind;
  price: string | null;
  durationMin: number;
  doctorIds: string[];
  isActive: boolean;
}

export const SERVICES: SeedService[] = [
  {
    id: 'svc-1',
    name: 'كشف أسنان',
    categoryId: 'cat-1',
    kind: 'CONSULTATION',
    price: '300',
    durationMin: 20,
    doctorIds: ['doc-1', 'doc-3'],
    isActive: true,
  },
  {
    id: 'svc-2',
    name: 'تنظيف وتلميع الأسنان',
    categoryId: 'cat-1',
    kind: 'PROCEDURE',
    price: '600',
    durationMin: 40,
    doctorIds: ['doc-1', 'doc-3'],
    isActive: true,
  },
  {
    id: 'svc-3',
    name: 'حشو عصب',
    categoryId: 'cat-1',
    kind: 'PROCEDURE',
    price: '1800',
    durationMin: 60,
    doctorIds: ['doc-3'],
    isActive: true,
  },
  {
    id: 'svc-4',
    name: 'تبييض الأسنان بالليزر',
    categoryId: 'cat-1',
    kind: 'SESSION',
    price: '2500',
    durationMin: 60,
    doctorIds: ['doc-1'],
    isActive: true,
  },
  {
    id: 'svc-5',
    name: 'زراعة سن',
    categoryId: 'cat-1',
    kind: 'OPERATION',
    price: '12000',
    durationMin: 90,
    doctorIds: ['doc-1'],
    isActive: true,
  },
  {
    id: 'svc-6',
    name: 'كشف جلدية',
    categoryId: 'cat-2',
    kind: 'CONSULTATION',
    price: '400',
    durationMin: 20,
    doctorIds: ['doc-2'],
    isActive: true,
  },
  {
    id: 'svc-7',
    name: 'جلسة ليزر إزالة الشعر',
    categoryId: 'cat-2',
    kind: 'SESSION',
    price: '900',
    durationMin: 45,
    doctorIds: ['doc-2', 'doc-5'],
    isActive: true,
  },
  {
    id: 'svc-8',
    name: 'تقشير كيميائي',
    categoryId: 'cat-2',
    kind: 'SESSION',
    price: '1200',
    durationMin: 40,
    doctorIds: ['doc-2'],
    isActive: true,
  },
  {
    id: 'svc-9',
    name: 'حقن البوتوكس',
    categoryId: 'cat-2',
    kind: 'PROCEDURE',
    price: null,
    durationMin: 30,
    doctorIds: ['doc-5'],
    isActive: true,
  },
  {
    id: 'svc-10',
    name: 'جلسة علاج طبيعي',
    categoryId: 'cat-3',
    kind: 'SESSION',
    price: '350',
    durationMin: 45,
    doctorIds: ['doc-4'],
    isActive: true,
  },
  {
    id: 'svc-11',
    name: 'تقييم إصابة',
    categoryId: 'cat-3',
    kind: 'CONSULTATION',
    price: '250',
    durationMin: 30,
    doctorIds: ['doc-4'],
    isActive: true,
  },
  {
    id: 'svc-12',
    name: 'استشارة تغذية',
    categoryId: 'cat-4',
    kind: 'CONSULTATION',
    price: '300',
    durationMin: 30,
    doctorIds: ['doc-6'],
    isActive: true,
  },
  {
    id: 'svc-13',
    name: 'متابعة تغذية',
    categoryId: 'cat-4',
    kind: 'FOLLOW_UP',
    price: '150',
    durationMin: 15,
    doctorIds: ['doc-6'],
    isActive: false,
  },
  {
    id: 'svc-14',
    name: 'شفط الدهون',
    categoryId: 'cat-5',
    kind: 'OPERATION',
    price: '35000',
    durationMin: 180,
    doctorIds: ['doc-5'],
    isActive: true,
  },
  {
    id: 'svc-15',
    name: 'تجميل الأنف',
    categoryId: 'cat-5',
    kind: 'OPERATION',
    price: '45000',
    durationMin: 150,
    doctorIds: ['doc-5'],
    isActive: true,
  },
];

export const PACKAGES = [
  {
    id: 'pkg-1',
    name: 'باقة ليزر 6 جلسات',
    categoryId: 'cat-2',
    price: '4500',
    validityDays: 180,
    serviceIds: ['svc-7'],
    quantity: 6,
  },
  {
    id: 'pkg-2',
    name: 'باقة علاج طبيعي 10 جلسات',
    categoryId: 'cat-3',
    price: '3000',
    validityDays: 90,
    serviceIds: ['svc-10'],
    quantity: 10,
  },
  {
    id: 'pkg-3',
    name: 'باقة تنظيف سنوية',
    categoryId: 'cat-1',
    price: '1500',
    validityDays: 365,
    serviceIds: ['svc-2'],
    quantity: 3,
  },
  {
    id: 'pkg-4',
    name: 'باقة نضارة البشرة',
    categoryId: 'cat-2',
    price: '5000',
    validityDays: 120,
    serviceIds: ['svc-8'],
    quantity: 5,
  },
];

export interface SeedPatient {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  hasAccount: boolean;
  createdAt: string;
}

const PATIENT_NAMES = [
  'محمد عبد الله',
  'فاطمة الزهراء علي',
  'محمود حسن',
  'نورهان إبراهيم',
  'يوسف مصطفى',
  'مريم خالد',
  'عمر السيد',
  'آية محمود',
  'خالد عبد العزيز',
  'هبة سمير',
  'مصطفى كمال',
  'رنا أشرف',
  'إسلام فتحي',
  'دينا مجدي',
  'أحمد رضا',
  'سلمى طارق',
  'علي حسين',
  'ندى وليد',
  'حسام الدين عادل',
  'شيماء رمضان',
  'كريم نبيل',
  'منة الله شريف',
  'طارق جمال',
  'إيمان صلاح',
  'زياد عمرو',
  'لمياء فاروق',
  'شريف منير',
  'جنى أيمن',
  'عبد الرحمن ماهر',
  'ريهام سعيد',
];

export const PATIENTS: SeedPatient[] = PATIENT_NAMES.map((fullName, index) => ({
  id: `pt-${index + 1}`,
  fullName,
  phone: `+2010${String(20000000 + index * 137911).slice(0, 8)}`,
  email: index % 3 === 0 ? `patient${index + 1}@example.com` : null,
  hasAccount: index % 3 === 0,
  createdAt: at(-(index * 9 + 3)),
}));

export interface SeedMember {
  /** ClinicMember id. */
  id: string;
  /** Profile id (the signed-in `User.id`). */
  profileId: string;
  fullName: string;
  email: string;
  phone: string;
  role: StaffRole;
  clinicRoleId: string | null;
  clinicRoleName: string | null;
  allBranches: boolean;
  branchIds: string[];
  hasLoggedIn: boolean;
  doctorId: string | null;
  createdAt: string;
}

export const CLINIC_ROLES: {
  id: string;
  name: string;
  description: string;
  permissions: PermissionKey[];
}[] = [
  {
    id: 'role-1',
    name: 'موظف استقبال',
    description: 'المواعيد والرسائل والمرضى',
    permissions: ['appointments', 'messages', 'quick_replies', 'patients', 'patient_packages'],
  },
  {
    id: 'role-2',
    name: 'مدير فرع',
    description: 'كل ما يخص الفرع والتقارير',
    permissions: [
      'appointments',
      'operations',
      'doctors',
      'services',
      'offers',
      'patient_packages',
      'patients',
      'branches',
      'reports',
    ],
  },
  {
    id: 'role-3',
    name: 'منسق عمليات',
    description: 'متابعة العمليات والمرضى',
    permissions: ['operations', 'patients', 'medical_records'],
  },
];

export const MEMBERS: SeedMember[] = [
  {
    id: 'mem-1',
    profileId: 'u-admin',
    fullName: 'هاني مراد',
    email: 'admin@clinica.test',
    phone: '+201000000001',
    role: 'ADMIN',
    clinicRoleId: null,
    clinicRoleName: null,
    allBranches: true,
    branchIds: [],
    hasLoggedIn: true,
    doctorId: null,
    createdAt: at(-400),
  },
  {
    id: 'mem-2',
    profileId: 'u-staff',
    fullName: 'رحاب عادل',
    email: 'staff@clinica.test',
    phone: '+201000000002',
    role: 'STAFF',
    clinicRoleId: 'role-1',
    clinicRoleName: 'موظف استقبال',
    allBranches: false,
    branchIds: ['br-1'],
    hasLoggedIn: true,
    doctorId: null,
    createdAt: at(-200),
  },
  {
    id: 'mem-3',
    profileId: 'u-staff-2',
    fullName: 'وليد شوقي',
    email: 'walid@clinica.test',
    phone: '+201000000003',
    role: 'STAFF',
    clinicRoleId: 'role-2',
    clinicRoleName: 'مدير فرع',
    allBranches: false,
    branchIds: ['br-2'],
    hasLoggedIn: true,
    doctorId: null,
    createdAt: at(-150),
  },
  {
    id: 'mem-4',
    profileId: 'u-staff-3',
    fullName: 'سمر جلال',
    email: 'samar@clinica.test',
    phone: '+201000000004',
    role: 'STAFF',
    clinicRoleId: 'role-3',
    clinicRoleName: 'منسق عمليات',
    allBranches: true,
    branchIds: [],
    hasLoggedIn: false,
    doctorId: null,
    createdAt: at(-5),
  },
  {
    id: 'mem-5',
    profileId: 'u-doctor',
    fullName: 'د. أحمد سامي',
    email: 'doctor@clinica.test',
    phone: '+201011112222',
    role: 'DOCTOR',
    clinicRoleId: null,
    clinicRoleName: null,
    allBranches: false,
    branchIds: ['br-1', 'br-2'],
    hasLoggedIn: true,
    doctorId: 'doc-1',
    createdAt: at(-380),
  },
  {
    id: 'mem-6',
    profileId: 'u-doctor-2',
    fullName: 'د. منى عبد الرحمن',
    email: 'mona@clinica.test',
    phone: '+201022223333',
    role: 'DOCTOR',
    clinicRoleId: null,
    clinicRoleName: null,
    allBranches: false,
    branchIds: ['br-1', 'br-3'],
    hasLoggedIn: true,
    doctorId: 'doc-2',
    createdAt: at(-300),
  },
];

const clinicSummary = {
  id: CLINIC.id,
  name: CLINIC.name,
  slug: CLINIC.slug,
  kind: CLINIC.kind,
  logoUrl: CLINIC.logoUrl,
};

/** The users the mock login can return (email decides which). */
export const USERS: Record<'admin' | 'staff' | 'doctor', User> = {
  admin: {
    id: 'u-admin',
    fullName: 'هاني مراد',
    email: 'admin@clinica.test',
    phone: '+201000000001',
    avatarUrl: null,
    role: 'ADMIN',
    permissions: ALL_PERMISSIONS,
    allBranches: true,
    branchIds: [],
    doctorId: null,
    assistantEnabled: true,
    clinic: clinicSummary,
  },
  staff: {
    id: 'u-staff',
    fullName: 'رحاب عادل',
    email: 'staff@clinica.test',
    phone: '+201000000002',
    avatarUrl: null,
    role: 'STAFF',
    permissions: CLINIC_ROLES[0].permissions,
    allBranches: false,
    branchIds: ['br-1'],
    doctorId: null,
    assistantEnabled: false,
    clinic: clinicSummary,
  },
  doctor: {
    id: 'u-doctor',
    fullName: 'د. أحمد سامي',
    email: 'doctor@clinica.test',
    phone: '+201011112222',
    avatarUrl: null,
    role: 'DOCTOR',
    permissions: [],
    allBranches: false,
    branchIds: ['br-1', 'br-2'],
    doctorId: 'doc-1',
    assistantEnabled: true,
    clinic: clinicSummary,
  },
};

// ---- lookup helpers -------------------------------------------------------

export const findPatient = (id: string) => PATIENTS.find((p) => p.id === id) ?? PATIENTS[0];
export const findDoctor = (id: string) => DOCTORS.find((d) => d.id === id) ?? DOCTORS[0];
export const findBranch = (id: string | null | undefined) =>
  BRANCHES.find((b) => b.id === id) ?? BRANCHES[0];
export const findService = (id: string) => SERVICES.find((s) => s.id === id) ?? SERVICES[0];
export const findCategory = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
export const specialtyName = (id: string | null | undefined) =>
  SPECIALTIES.find((s) => s.id === id)?.name ?? null;

// ---- shared appointments --------------------------------------------------
// One appointment list every feature agrees on (home, appointments, patients,
// doctors, packages). Times are relative to today so "today" is never empty.

export type SeedAppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface SeedAppointment {
  id: string;
  patientId: string;
  doctorId: string;
  branchId: string;
  serviceIds: string[];
  date: string;
  startTime: string;
  endTime: string;
  status: SeedAppointmentStatus;
  patientNotes: string | null;
  cancellationReason: string | null;
  createdAt: string;
}

const STATUS_BY_OFFSET = (offset: number, index: number): SeedAppointmentStatus => {
  if (offset < 0)
    return (['COMPLETED', 'COMPLETED', 'COMPLETED', 'NO_SHOW', 'CANCELLED'] as const)[index % 5];
  if (offset === 0) return (['CONFIRMED', 'PENDING', 'COMPLETED', 'CONFIRMED'] as const)[index % 4];
  return (['PENDING', 'CONFIRMED', 'PENDING', 'CANCELLED'] as const)[index % 4];
};

const pad = (n: number) => String(n).padStart(2, '0');

export const APPOINTMENTS: SeedAppointment[] = Array.from({ length: 48 }, (_, index) => {
  const offset = (index % 12) - 5; // 5 days back .. 6 days ahead
  const doctor = DOCTORS.filter((d) => d.isActive)[index % 5];
  const service = SERVICES.find((s) => s.doctorIds.includes(doctor.id)) ?? SERVICES[0];
  const startHour = 10 + (index % 8);
  const status = STATUS_BY_OFFSET(offset, index);
  return {
    id: `apt-${index + 1}`,
    patientId: PATIENTS[index % PATIENTS.length].id,
    doctorId: doctor.id,
    branchId: doctor.branchIds[index % doctor.branchIds.length],
    serviceIds: [service.id],
    date: day(offset),
    startTime: `${pad(startHour)}:${index % 2 ? '30' : '00'}`,
    endTime: `${pad(startHour)}:${index % 2 ? '50' : '20'}`,
    status,
    patientNotes: index % 6 === 0 ? 'أفضّل موعد بعد العصر لو أمكن' : null,
    cancellationReason: status === 'CANCELLED' ? 'المريض اعتذر لظروف سفر' : null,
    createdAt: at(offset - 3),
  };
}).sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));

export const appointmentsOfPatient = (patientId: string) =>
  APPOINTMENTS.filter((a) => a.patientId === patientId);
export const appointmentsOfDoctor = (doctorId: string) =>
  APPOINTMENTS.filter((a) => a.doctorId === doctorId);
