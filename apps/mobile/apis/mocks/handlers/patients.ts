/** Dummy-data routes for patients. TEMPORARY — see apis/mocks/router.ts. */
import {
  CreatePatientBody,
  CreatePatientResponse,
  PatientDetail,
  PatientListItem,
  PatientOption,
  UpdatePatientBody,
} from '@/apis/services/patients/types';
import { MockRoute, mockError } from '../router';
import { PATIENTS, SeedPatient, appointmentsOfDoctor, appointmentsOfPatient } from '../seed';
import { isMockDoctor, mockDoctorId } from '../session';
import { matchesSearch, newId, paginate, readBody } from '../utils';

const toListItem = (p: SeedPatient): PatientListItem => {
  const appointments = appointmentsOfPatient(p.id);
  const last =
    [...appointments].reverse().find((a) => a.status === 'COMPLETED') ?? appointments.at(-1);
  return {
    id: p.id,
    fullName: p.fullName,
    phone: p.phone,
    email: p.email,
    appointmentsCount: appointments.length,
    lastAppointment: last ? { date: last.date, status: last.status } : null,
    createdAt: p.createdAt,
  };
};

const toDetail = (p: SeedPatient): PatientDetail => {
  const appointments = appointmentsOfPatient(p.id);
  return {
    id: p.id,
    fullName: p.fullName,
    phone: p.phone,
    email: p.email,
    hasAccount: p.hasAccount,
    appointmentsCount: appointments.length,
    treatmentRecordsCount: appointments.filter((a) => a.status === 'COMPLETED').length,
    createdAt: p.createdAt,
  };
};

const getPatient = (id: string) => {
  const patient = PATIENTS.find((p) => p.id === id);
  if (!patient) throw mockError(404, 'المريض غير موجود');
  return patient;
};

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/patients',
    handler: ({ query }) => {
      // Doctors only see patients they have treated.
      const doctorPatients = isMockDoctor()
        ? new Set(appointmentsOfDoctor(mockDoctorId()).map((a) => a.patientId))
        : null;
      const items = PATIENTS.filter(
        (p) =>
          (!doctorPatients || doctorPatients.has(p.id)) &&
          matchesSearch(query.search, p.fullName, p.phone, p.email)
      ).map(toListItem);
      return paginate(items, query);
    },
  },
  {
    method: 'GET',
    path: '/patients/search',
    handler: ({ query }): PatientOption[] =>
      PATIENTS.filter((p) => matchesSearch(query.search, p.fullName, p.phone))
        .slice(0, 10)
        .map(({ id, fullName, phone }) => ({ id, fullName, phone })),
  },
  {
    method: 'GET',
    path: '/patients/:id',
    handler: ({ params }) => toDetail(getPatient(params.id)),
  },
  {
    method: 'POST',
    path: '/patients',
    handler: ({ body }): CreatePatientResponse => {
      const input = readBody<CreatePatientBody>(body);
      const patient: SeedPatient = {
        id: newId('pt'),
        fullName: input.fullName ?? '',
        phone: input.phone ?? '',
        email: input.email || null,
        hasAccount: false,
        createdAt: new Date().toISOString(),
      };
      PATIENTS.unshift(patient);
      return { patient: toDetail(patient), outcome: patient.email ? 'INVITED' : 'CREATED' };
    },
  },
  {
    method: 'PATCH',
    path: '/patients/:id',
    handler: ({ params, body }) => {
      const patient = getPatient(params.id);
      const input = readBody<UpdatePatientBody>(body);
      Object.assign(patient, {
        fullName: input.fullName ?? patient.fullName,
        phone: input.phone ?? patient.phone,
        email: input.email === undefined ? patient.email : input.email,
      });
      return toDetail(patient);
    },
  },
];

export default routes;
