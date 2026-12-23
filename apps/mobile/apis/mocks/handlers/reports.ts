/** Dummy-data routes for the reports feature. TEMPORARY — see apis/mocks/router.ts. */
import { APPOINTMENT_STATUSES } from '@/apis/@types/common';
import {
  AppointmentStatusCount,
  CatalogReport,
  DataReportRecipient,
  DataReportSettings,
  DoctorWorkload,
  ExportFileResponse,
  OfferUsageRow,
  PackageSoldRow,
  ReportsOverview,
  TopServiceRow,
  UpdateDataReportSettingsBody,
} from '@/apis/services/reports/types';
import { aiUnitsStats } from '../data/ai';
import { MockRoute } from '../router';
import {
  APPOINTMENTS,
  CLINIC_ROLES,
  DOCTORS,
  MEMBERS,
  PACKAGES,
  SERVICES,
  SeedMember,
  appointmentsOfDoctor,
} from '../seed';
import { mockUser } from '../session';
import { day, readBody } from '../utils';

const scaled = (base30: number, days: number) => Math.max(0, Math.round((base30 * days) / 30));
const money = (value: number) => String(Math.round(value));

// Overview ------------------------------------------------------------------

const appointmentStatus = (total: number): AppointmentStatusCount[] =>
  APPOINTMENT_STATUSES.map((status) => ({
    status,
    count: Math.round(
      (total * APPOINTMENTS.filter((a) => a.status === status).length) / APPOINTMENTS.length
    ),
  }));

/** Visits per 30 days for the priced services shown in "top services". */
const SERVICE_VISITS: Record<string, number> = {
  'svc-1': 96,
  'svc-6': 74,
  'svc-7': 68,
  'svc-2': 52,
  'svc-10': 47,
  'svc-8': 31,
  'svc-3': 22,
  'svc-4': 14,
  'svc-5': 4,
  'svc-14': 2,
};

const PACKAGES_SOLD: Record<string, number> = { 'pkg-1': 12, 'pkg-2': 7, 'pkg-3': 9, 'pkg-4': 5 };

const OFFERS = [
  { offerId: 'offer-1', name: 'خصم 20% على تنظيف الأسنان', uses30: 18, discountPerUse: 120 },
  {
    offerId: 'offer-2',
    name: 'كشف جلدية بـ 250 جنيه بدلًا من 400',
    uses30: 25,
    discountPerUse: 150,
  },
  { offerId: 'offer-3', name: 'جلسة ليزر هدية مع باقة الليزر', uses30: 6, discountPerUse: 900 },
  { offerId: 'offer-4', name: 'خصم الجمعة البيضاء 15%', uses30: 3, discountPerUse: 340 },
];

const catalogReport = (days: number): CatalogReport => {
  const topServices: TopServiceRow[] = Object.entries(SERVICE_VISITS)
    .map(([serviceId, base]) => {
      const service = SERVICES.find((s) => s.id === serviceId)!;
      const visits = scaled(base, days);
      return {
        serviceId,
        name: service.name,
        visits,
        revenue: money(visits * Number(service.price ?? 0)),
      };
    })
    .sort((a, b) => Number(b.revenue) - Number(a.revenue));

  const packages: PackageSoldRow[] = PACKAGES.map((pkg) => {
    const count = scaled(PACKAGES_SOLD[pkg.id] ?? 0, days);
    return { packageId: pkg.id, name: pkg.name, count, revenue: money(count * Number(pkg.price)) };
  }).sort((a, b) => b.count - a.count);

  const offers: OfferUsageRow[] = OFFERS.map((offer) => {
    const uses = scaled(offer.uses30, days);
    return {
      offerId: offer.offerId,
      name: offer.name,
      uses,
      discountTotal: money(uses * offer.discountPerUse),
    };
  });

  const sumOf = <T>(rows: T[], pick: (row: T) => number) =>
    rows.reduce((total, row) => total + pick(row), 0);

  return {
    serviceRevenue: money(sumOf(topServices, (r) => Number(r.revenue))),
    serviceVisits: sumOf(topServices, (r) => r.visits),
    packagesRevenue: money(sumOf(packages, (r) => Number(r.revenue))),
    packagesSold: sumOf(packages, (r) => r.count),
    unpaidPackages: scaled(4, days),
    consumedUnits: scaled(182, days),
    consumedSessions: scaled(146, days),
    unitsBeyondBalance: scaled(9, days),
    topServices,
    packages,
    offers,
    offersDiscountTotal: money(sumOf(offers, (r) => Number(r.discountTotal))),
  };
};

const doctorWorkloads = (days: number): DoctorWorkload[] =>
  DOCTORS.filter((d) => d.isActive)
    .map((doctor) => {
      const own = appointmentsOfDoctor(doctor.id);
      const share = own.length / APPOINTMENTS.length;
      const appointments = scaled(Math.round(share * 405), days);
      const completedShare = own.length
        ? own.filter((a) => a.status === 'COMPLETED').length / own.length
        : 0.5;
      return {
        doctorId: doctor.id,
        doctorName: doctor.fullName,
        appointments,
        completed: Math.round(appointments * Math.max(0.45, completedShare)),
      };
    })
    .sort((a, b) => b.appointments - a.appointments);

const overview = (days: number): ReportsOverview => {
  const appointments = scaled(405, days);
  const status = appointmentStatus(appointments);
  const countOf = (key: string) => status.find((s) => s.status === key)?.count ?? 0;
  const statusTotal = status.reduce((total, s) => total + s.count, 0) || 1;
  const doctors = DOCTORS.filter((d) => d.isActive).length;
  const admins = MEMBERS.filter((m) => m.role !== 'DOCTOR').length;
  const patients = 640 + scaled(85, days);
  const user = mockUser();
  const canSeeAi = user.role === 'ADMIN' || user.permissions.includes('agent');

  return {
    totals: {
      users: patients + doctors + admins,
      doctors,
      appointments,
      conversations: scaled(286, days),
    },
    appointmentStatus: status,
    cancelRate: Math.round((countOf('CANCELLED') / statusTotal) * 1000) / 10,
    completionRate: Math.round((countOf('COMPLETED') / statusTotal) * 1000) / 10,
    userDistribution: { patients, doctors, admins },
    catalog: catalogReport(days),
    aiUnits: canSeeAi ? aiUnitsStats(days) : null,
    doctorWorkloads: doctorWorkloads(days),
  };
};

// Daily WhatsApp report ----------------------------------------------------

const LINKED_MEMBERS = new Set(['mem-1', 'mem-3', 'mem-5']);

const hasReportsPermission = (member: SeedMember) =>
  member.role === 'ADMIN' ||
  !!CLINIC_ROLES.find((r) => r.id === member.clinicRoleId)?.permissions.includes('reports');

const toRecipient = (member: SeedMember): DataReportRecipient => ({
  memberId: member.id,
  fullName: member.fullName,
  hasReportsPermission: hasReportsPermission(member),
  whatsappLinked: LINKED_MEMBERS.has(member.id),
});

const reportSettings = {
  enabled: true,
  sendMinute: 22 * 60 + 30,
  coverage: 'TODAY' as DataReportSettings['coverage'],
  recipientIds: ['mem-1', 'mem-3'],
};

const settingsResponse = (): DataReportSettings => ({
  enabled: reportSettings.enabled,
  sendMinute: reportSettings.sendMinute,
  coverage: reportSettings.coverage,
  recipients: MEMBERS.filter((m) => reportSettings.recipientIds.includes(m.id)).map(toRecipient),
  candidates: MEMBERS.map(toRecipient),
});

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/reports/overview',
    handler: ({ query }): ReportsOverview => {
      const days = Number(query.days);
      return overview(days === 7 || days === 90 ? days : 30);
    },
  },
  {
    method: 'POST',
    path: '/reports/patients-export',
    handler: (): ExportFileResponse => ({
      url: 'https://example.com/exports/patients.xlsx',
      fileName: `patients-${day()}.xlsx`,
    }),
  },
  {
    method: 'GET',
    path: '/reports/daily-whatsapp',
    handler: (): DataReportSettings => settingsResponse(),
  },
  {
    method: 'PUT',
    path: '/reports/daily-whatsapp',
    handler: ({ body }): DataReportSettings => {
      const patch = readBody<UpdateDataReportSettingsBody>(body);
      if (patch.enabled !== undefined) reportSettings.enabled = patch.enabled;
      if (patch.sendMinute !== undefined) reportSettings.sendMinute = Number(patch.sendMinute);
      if (patch.coverage) reportSettings.coverage = patch.coverage;
      if (patch.recipientIds) reportSettings.recipientIds = [...patch.recipientIds];
      return settingsResponse();
    },
  },
];

export default routes;
