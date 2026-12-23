import { AppointmentStatus, DateString, ID, TimeString } from '@/apis/@types/common';

export interface AiUnitsSummary {
  unitBalance: number;
  lowUnitsThreshold: number;
}

/** "Recent activity" entry: an appointment or an incoming message. */
export interface ActivityItem {
  id: ID;
  kind: 'APPOINTMENT' | 'MESSAGE';
  /** e.g. patient name. */
  label: string;
  /** e.g. doctor name or message preview. */
  subLabel: string | null;
  status: AppointmentStatus | null;
  createdAt: DateString;
  /** Appointment id or conversation id to open. */
  targetId: ID;
}

export interface AdminDashboard {
  /** Hidden (null) for branch-limited staff. */
  totalUsers: number | null;
  doctors: number;
  totalAppointments: number;
  /** Hidden (null) for branch-limited staff. */
  conversations: number | null;
  pending: number;
  confirmed: number;
  cancelled: number;
  completed: number;
  /** Null when the member lacks the `agent` permission. */
  aiUnits: AiUnitsSummary | null;
  recentActivity: ActivityItem[];
}

export interface DoctorUpcomingAppointment {
  id: ID;
  patientName: string;
  date: DateString;
  startTime: TimeString | null;
  endTime: TimeString | null;
  orderNumber: number | null;
  status: AppointmentStatus;
}

export interface DoctorDashboard {
  firstName: string;
  todayAppointments: number;
  /** PENDING + CONFIRMED. */
  waiting: number;
  completed: number;
  totalPatients: number;
  upcoming: DoctorUpcomingAppointment[];
}
