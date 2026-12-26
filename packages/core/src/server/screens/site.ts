import "#server-only";
import { AppointmentStatus, ClinicKind } from "@prisma/client";
import type { ClinicSummary } from "../../lib/auth-context";
import { creditLineText } from "../../lib/packages";
import { pageRequest } from "../../lib/pagination";
import { prisma } from "../../lib/prisma";
import * as Appointments from "../services/appointments";
import { listBranches } from "../services/branches";
import { listCategories, listPublicServices } from "../services/catalog";
import { getSoloDoctor } from "../services/clinic-kind";
import { activeDoctorStats, listPatientHistoryDoctors } from "../services/doctors";
import { listPackages, listPatientPackages } from "../services/packages";
import { listPastVisits } from "../services/patientPortal";
import { publicDoctorDirectory } from "../services/publicSite";
import { listPatientRecordsPage } from "../services/treatments";

/** The platform's own home page. */
export async function platformHome() {
  return { clinicCount: await prisma.clinic.count({ where: { isActive: true } }) };
}

/** A clinic's home page, as anyone may see it. Every field is picked: notes written for
 *  the AI assistant, and what isn't on sale, never leave the server. */
export async function clinicHome(clinic: Pick<ClinicSummary, "id" | "kind">) {
  // A solo-doctor clinic presents its one doctor: no grid, specialties or doctor count.
  const isSolo = clinic.kind === ClinicKind.SOLO_DOCTOR;
  const [
    soloDoctor,
    doctorStats,
    doctors,
    appointmentCount,
    services,
    packages,
    categories,
    branches,
  ] = await Promise.all([
    isSolo ? getSoloDoctor(clinic.id) : null,
    isSolo ? null : activeDoctorStats(clinic.id),
    isSolo ? null : publicDoctorDirectory(clinic.id),
    Appointments.countAppointments(clinic.id, { status: AppointmentStatus.COMPLETED }),
    listPublicServices(clinic.id),
    listPackages(clinic.id, null),
    listCategories(clinic.id),
    listBranches(clinic.id, { activeOnly: true }),
  ]);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const serviceName = new Map(services.map((s) => [s.id, s.name]));
  const openCategories = new Set(categories.filter((c) => c.isActive).map((c) => c.id));

  return {
    soloDoctor,
    doctorStats,
    doctors,
    appointmentCount,
    services: services.map((s) => ({
      id: s.id,
      name: s.name,
      categoryId: s.categoryId,
      categoryName: s.categoryName,
      pricingType: s.pricingType,
      unitLabel: s.unitLabel,
      description: s.description,
      durationMin: s.durationMin,
      bookable: s.bookable,
      price: s.price,
      offer: s.offer && { label: s.offer.label, price: s.offer.price, endsAt: s.offer.endsAt },
      tiers: s.tiers,
    })),
    packages: packages
      .filter((p) => p.isActive && openCategories.has(p.categoryId))
      .map((p) => ({
        id: p.id,
        name: p.name,
        categoryName: categoryName.get(p.categoryId) ?? "",
        description: p.description,
        terms: p.terms,
        includes: p.items.map((item) =>
          creditLineText(item, {
            category: (id) => categoryName.get(id),
            service: (id) => serviceName.get(id),
          })
        ),
        price: p.price,
        validityDays: p.validityDays,
        branches: branches
          .filter((b) => p.allBranches || p.branches.some((r) => r.branchId === b.id))
          .map((b) => ({ id: b.id, name: b.name })),
      })),
  };
}

/** What a signed-in patient also sees there: their own, at this clinic only. */
export async function patientHome(clinicId: string, patientId: string) {
  // As long as the pages /api/my/{visits,records} answer next.
  const firstPage = pageRequest(1, 10);
  const [upcoming, stats, pastVisits, records, historyDoctors, packages, categories, services] =
    await Promise.all([
      Appointments.getPatientAppointments(patientId, { clinicId, upcoming: true, limit: 6 }),
      Appointments.getPatientStats(patientId, clinicId),
      listPastVisits(clinicId, patientId, {}, firstPage),
      listPatientRecordsPage({ clinicId, patientId }, {}, firstPage),
      listPatientHistoryDoctors(clinicId, patientId),
      listPatientPackages(clinicId, patientId),
      listCategories(clinicId),
      listPublicServices(clinicId),
    ]);
  return {
    upcoming,
    stats,
    pastVisits,
    records,
    historyDoctors,
    packages,
    /** For what is left in a package. */
    names: {
      categories: Object.fromEntries(categories.map((c) => [c.id, c.name])),
      services: Object.fromEntries(services.map((s) => [s.id, s.name])),
    },
  };
}
