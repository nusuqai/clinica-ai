import "#server-only";
import { practitionerName } from "../../lib/doctor-title";
import { MAX_PAGE_SIZE, mapPage, pageRequest, type PageRequest } from "../../lib/pagination";
import { listServiceProviders, serviceNamesByDoctor } from "./catalog";
import { listDoctorsPage, type DoctorWithProfile } from "./doctors";

// What a clinic's public website shows to anyone. Only fields picked here leave the server.

function toPublicDoctor(d: DoctorWithProfile, services: Map<string, string[]>) {
  return {
    id: d.id,
    specialty: d.specialty,
    specialtyId: d.specialtyId,
    title: d.title,
    sex: d.sex,
    // Searched too, so «تقويم» or «زراعة» finds the doctor.
    expertiseAreas: d.expertiseAreas,
    qualifications: d.qualifications,
    services: services.get(d.id) ?? [],
    profile: {
      fullName: d.profile.fullName,
      phone: d.profile.phone,
      avatarUrl: d.profile.avatarUrl,
    },
    _count: { appointments: d._count.appointments },
  };
}
export type PublicDoctor = ReturnType<typeof toPublicDoctor>;

/** The clinic's active doctors, by name and specialty. */
export async function listPublicDoctors(
  clinicId: string,
  filters: { query?: string; specialtyId?: string },
  req: PageRequest
) {
  const page = await listDoctorsPage(clinicId, { ...filters, status: "active" }, req);
  const services = await serviceNamesByDoctor(page.items.map((d) => d.id));
  return mapPage(page, (d) => toPublicDoctor(d, services));
}

/** All of them at once, for the section that searches in the browser. A clinic's team is
 *  small; MAX_PAGE_SIZE caps it. */
export async function publicDoctorDirectory(clinicId: string): Promise<PublicDoctor[]> {
  return (await listPublicDoctors(clinicId, {}, pageRequest(1, MAX_PAGE_SIZE))).items;
}

/** Who provides a service, and where. */
export async function listPublicProviders(clinicId: string, serviceId: string) {
  const providers = await listServiceProviders(clinicId, serviceId);
  return (providers ?? []).map((p) => ({
    id: p.doctorId,
    name: practitionerName(p.fullName, p.title),
    specialty: p.specialty ?? "",
    branches: p.branches.map((b) => b.name),
  }));
}
export type PublicProvider = Awaited<ReturnType<typeof listPublicProviders>>[number];
