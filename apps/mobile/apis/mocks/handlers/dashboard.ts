/** Dummy-data routes for the home dashboards. TEMPORARY — see apis/mocks/router.ts. */
import { ActivityItem, AdminDashboard, DoctorDashboard } from '@/apis/services/dashboard/types';
import { MockRoute } from '../router';
import { APPOINTMENTS, DOCTORS, PATIENTS, appointmentsOfDoctor, findPatient } from '../seed';
import { mockDoctorId, mockUser } from '../session';
import { day, minutesAgo } from '../utils';

const count = (status: string) => APPOINTMENTS.filter((a) => a.status === status).length;

const adminDashboard = (): AdminDashboard => {
  const user = mockUser();
  const isBranchLimited = user.role === 'STAFF' && !user.allBranches;
  return {
    totalUsers: isBranchLimited ? null : PATIENTS.length + 6,
    doctors: DOCTORS.filter((d) => d.isActive).length,
    totalAppointments: APPOINTMENTS.length,
    conversations: isBranchLimited ? null : 37,
    pending: count('PENDING'),
    confirmed: count('CONFIRMED'),
    cancelled: count('CANCELLED'),
    completed: count('COMPLETED'),
    aiUnits: user.role === 'ADMIN' ? { unitBalance: 1840, lowUnitsThreshold: 500 } : null,
    recentActivity: (
      [
        ...APPOINTMENTS.slice(-6, -2).map((a, index) => ({
          id: `act-a-${a.id}`,
          kind: 'APPOINTMENT' as const,
          label: `حجز جديد — ${findPatient(a.patientId).fullName}`,
          subLabel: `${a.date} · ${a.startTime}`,
          status: a.status,
          createdAt: minutesAgo(15 + index * 47),
          targetId: a.id,
        })),
        {
          id: 'act-m-1',
          kind: 'MESSAGE',
          label: 'رسالة جديدة من نورهان إبراهيم',
          subLabel: 'هل يوجد موعد متاح بكرة؟',
          status: null,
          createdAt: minutesAgo(6),
          targetId: 'conv-1',
        },
        {
          id: 'act-m-2',
          kind: 'MESSAGE',
          label: 'رسالة جديدة من محمود حسن',
          subLabel: 'تمام، شكراً جزيلاً',
          status: null,
          createdAt: minutesAgo(95),
          targetId: 'conv-3',
        },
      ] as ActivityItem[]
    ).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
};

const doctorDashboard = (): DoctorDashboard => {
  const mine = appointmentsOfDoctor(mockDoctorId());
  const today = mine.filter((a) => a.date === day(0));
  return {
    firstName: mockUser()
      .fullName.replace(/^د\.\s*/, '')
      .split(' ')[0],
    todayAppointments: today.length,
    waiting: today.filter((a) => a.status === 'CONFIRMED' || a.status === 'PENDING').length,
    completed: mine.filter((a) => a.status === 'COMPLETED').length,
    totalPatients: new Set(mine.map((a) => a.patientId)).size,
    upcoming: mine
      .filter((a) => a.date >= day(0) && (a.status === 'PENDING' || a.status === 'CONFIRMED'))
      .slice(0, 5)
      .map((a) => ({
        id: a.id,
        patientName: findPatient(a.patientId).fullName,
        date: a.date,
        startTime: a.startTime,
        endTime: a.endTime,
        orderNumber: null,
        status: a.status,
      })),
  };
};

const routes: MockRoute[] = [
  { method: 'GET', path: '/dashboard/admin', handler: adminDashboard },
  { method: 'GET', path: '/dashboard/doctor', handler: doctorDashboard },
];

export default routes;
