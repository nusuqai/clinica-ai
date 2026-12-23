import { AiUnitsStats } from '@/apis/services/ai/types';
import { AppointmentStatus, DataReportCoverage, DateString, ID, Money } from '@/apis/@types/common';

export type ReportPeriodDays = 7 | 30 | 90;

export interface ReportsOverviewParams {
  days: ReportPeriodDays;
}

export interface ReportsTotals {
  users: number;
  doctors: number;
  appointments: number;
  conversations: number;
}

export interface AppointmentStatusCount {
  status: AppointmentStatus;
  count: number;
}

export interface UserDistribution {
  patients: number;
  doctors: number;
  admins: number;
}

export interface TopServiceRow {
  serviceId: ID;
  name: string;
  visits: number;
  revenue: Money;
}

export interface PackageSoldRow {
  packageId: ID;
  name: string;
  count: number;
  revenue: Money;
}

export interface OfferUsageRow {
  offerId: ID;
  name: string;
  uses: number;
  discountTotal: Money;
}

export interface CatalogReport {
  serviceRevenue: Money;
  serviceVisits: number;
  packagesRevenue: Money;
  packagesSold: number;
  unpaidPackages: number;
  consumedUnits: number;
  consumedSessions: number;
  /** Units used beyond the patient's package balance. */
  unitsBeyondBalance: number;
  topServices: TopServiceRow[];
  packages: PackageSoldRow[];
  offers: OfferUsageRow[];
  offersDiscountTotal: Money;
}

export interface DoctorWorkload {
  doctorId: ID;
  doctorName: string;
  appointments: number;
  completed: number;
}

export interface ReportsOverview {
  totals: ReportsTotals;
  appointmentStatus: AppointmentStatusCount[];
  /** Percent, 0–100. */
  cancelRate: number;
  /** Percent, 0–100. */
  completionRate: number;
  userDistribution: UserDistribution;
  catalog: CatalogReport;
  /** Null when the member lacks the `agent` permission. */
  aiUnits: AiUnitsStats | null;
  doctorWorkloads: DoctorWorkload[];
}

/** Filters of the patients Excel export. Every field is optional. */
export interface PatientsExportParams {
  from?: DateString;
  to?: DateString;
  branchId?: ID;
  doctorId?: ID;
  specialtyId?: ID;
  serviceId?: ID;
  status?: AppointmentStatus;
  patientId?: ID;
}

/** The generated file: a short-lived signed URL to download. */
export interface ExportFileResponse {
  url: string;
  fileName: string;
}

export interface DataReportRecipient {
  /** ClinicMember id. */
  memberId: ID;
  fullName: string;
  hasReportsPermission: boolean;
  whatsappLinked: boolean;
}

/** Daily data report sent on WhatsApp. */
export interface DataReportSettings {
  enabled: boolean;
  /** Minutes after midnight (clinic time). */
  sendMinute: number;
  coverage: DataReportCoverage;
  recipients: DataReportRecipient[];
  /** Team members that can be picked as recipients, with the same flags. */
  candidates: DataReportRecipient[];
}

export interface UpdateDataReportSettingsBody {
  enabled: boolean;
  sendMinute: number;
  coverage: DataReportCoverage;
  recipientIds: ID[];
}
