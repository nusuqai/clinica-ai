import "#server-only";
import type { ClinicContext } from "../../lib/auth-context";
import { servicePriceText } from "../../lib/catalog";
import { OPEN_OPERATION_STATUSES } from "../../lib/operations";
import { prisma } from "../../lib/prisma";
import { missing } from "../services/_result";
import { getDoctorAppointments } from "../services/appointments";
import { listDoctorServiceOptions, listPublicServices } from "../services/catalog";
import * as Doctors from "../services/doctors";
import { getPatientHealthProfile, listAnswerRevisions } from "../services/health-profile";
import { listOperations } from "../services/operations";
import { listSpecialtyOptions } from "../services/specialties";
import { assistantOpenFor } from "../services/staff/access";
import { authorizePatientHistory } from "../services/treatmentAccess";
import { listPatientRecords } from "../services/treatments";
import { branchesWithHours } from "./shared";

// The doctor's own dashboard. `doctorId` is always the signed-in doctor's.

/** Around every page: whether the team assistant is open to them. */
export async function doctorShell({ clinic, user }: ClinicContext) {
  return { assistantOpen: await assistantOpenFor(clinic.id, user.id) };
}

export async function doctorHome(doctorId: string) {
  const [stats, upcoming] = await Promise.all([
    Doctors.getDoctorStats(doctorId),
    getDoctorAppointments(doctorId, { upcoming: true, limit: 5 }),
  ]);
  return { stats, upcoming };
}

/** The operations they are the surgeon of: the open ones, and the latest of the rest. */
export async function doctorOperations(clinicId: string, doctorId: string) {
  const [open, past] = await Promise.all([
    listOperations(clinicId, null, { doctorId, statuses: OPEN_OPERATION_STATUSES }),
    listOperations(clinicId, null, { doctorId, statuses: ["CLOSED", "CANCELLED"] }, { take: 30 }),
  ]);
  return { open: open.items, past: past.items };
}

/** A patient's whole history at the clinic, for a doctor who has treated them. */
export async function doctorPatient(ctx: ClinicContext, patientId: string) {
  const access = await authorizePatientHistory(ctx, patientId);
  if (!access.ok) return missing("المريض غير موجود");
  const { clinicId } = access;
  const [patient, records, health, healthRevisions] = await Promise.all([
    prisma.profile.findUnique({
      where: { id: patientId },
      select: { fullName: true, phone: true },
    }),
    listPatientRecords({ clinicId, patientId }),
    getPatientHealthProfile(clinicId, patientId),
    listAnswerRevisions(clinicId, patientId),
  ]);
  if (!patient) return missing("المريض غير موجود");
  return { ok: true as const, data: { patient, records, health, healthRevisions } };
}

export async function doctorProfile(clinicId: string, doctorId: string) {
  const [doctor, specialties, own] = await Promise.all([
    Doctors.getDoctor(doctorId, clinicId),
    listSpecialtyOptions(clinicId),
    // What the clinic assigned to them, with a price of their own if it set one.
    prisma.doctorService.findMany({
      where: { doctorId },
      select: { serviceId: true, price: true },
    }),
  ]);
  if (!doctor) return missing("الطبيب غير موجود");
  const catalog = await listPublicServices(clinicId, { ids: own.map((o) => o.serviceId) });
  const services = catalog.map((service) => {
    const price = own.find((o) => o.serviceId === service.id)?.price;
    return {
      id: service.id,
      name: service.name,
      priceText: servicePriceText({
        ...service,
        price: price != null ? Number(price) : service.price,
      }),
    };
  });
  return { ok: true as const, data: { doctor, specialties, services } };
}

/** Their weekly rules, and what a rule is made of. */
export async function doctorRules(clinicId: string, doctorId: string) {
  const [doctor, rules, branches, services] = await Promise.all([
    Doctors.getDoctor(doctorId, clinicId),
    Doctors.listDoctorRules(doctorId),
    branchesWithHours(clinicId, null),
    listDoctorServiceOptions(doctorId),
  ]);
  const theirs = new Set(doctor?.branchIds);
  return { rules, services, branches: branches.filter((b) => theirs.has(b.id)) };
}

export function doctorSlots(doctorId: string) {
  return Doctors.listDoctorSlots(doctorId);
}
