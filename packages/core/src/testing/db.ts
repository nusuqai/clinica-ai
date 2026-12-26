import { prisma } from "../lib/prisma";

// Test fixtures. Tests run against the throwaway Postgres from
// docker/test/docker-compose.yml (`npm run test:db:up`), never a real database.

/** Refuses to run unless DATABASE_URL is a local database named `*_test`. */
export function assertTestDatabase(): void {
  const url = new URL(process.env.DATABASE_URL ?? "postgresql://unset/unset");
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (!local || !url.pathname.endsWith("_test")) {
    throw new Error("Tests need DATABASE_URL to be a local *_test database. Use `npm test`.");
  }
}

let n = 0;
/** Unique per call and per process, so test files can share one database. */
const unique = () => `${process.pid}-${Date.now().toString(36)}-${++n}`;

export async function makeClinic(data: { isActive?: boolean } = {}) {
  const slug = `t-${unique()}`;
  const clinic = await prisma.clinic.create({ data: { slug, name: slug, ...data } });
  const branches = [];
  for (const name of ["A", "B"]) {
    branches.push(await prisma.branch.create({ data: { clinicId: clinic.id, name } }));
  }
  return { ...clinic, branchA: branches[0], branchB: branches[1] };
}
export type TestClinic = Awaited<ReturnType<typeof makeClinic>>;

/** An account: of a clinic, or (for a platform admin) of none. */
export function makeProfile(data: { clinicId?: string; isPlatformAdmin?: boolean } = {}) {
  const { clinicId } = data;
  return prisma.profile.create({
    data: {
      fullName: `user ${unique()}`,
      isPlatformAdmin: data.isPlatformAdmin,
      user: { create: { clinicId } },
      ...(clinicId && { clinic: { connect: { id: clinicId } } }),
    },
  });
}

type MemberOptions =
  | { role: "ADMIN" | "DOCTOR" | "PATIENT" }
  | { role: "STAFF"; permissions: string[]; branchIds?: string[] };

export async function makeMember(clinicId: string, options: MemberOptions) {
  const profile = await makeProfile({ clinicId });
  const staff = options.role === "STAFF" ? options : null;
  await prisma.clinicMember.create({
    data: {
      user: { connect: { id: profile.id } },
      clinic: { connect: { id: clinicId } },
      role: options.role,
      ...(staff && {
        allBranches: !staff.branchIds,
        clinicRole: {
          create: { clinicId, name: `role ${unique()}`, permissions: staff.permissions },
        },
        branches: { create: (staff.branchIds ?? []).map((branchId) => ({ branchId })) },
      }),
    },
  });
  return profile;
}

/** A doctor with one bookable service and one free slot tomorrow. */
export async function makeBookableSlot(clinic: TestClinic, branchId = clinic.branchA.id) {
  const doctor = await prisma.doctor.create({
    data: {
      clinicId: clinic.id,
      fullName: "Dr",
      branches: { create: { branchId, clinicId: clinic.id } },
    },
  });
  const category = await prisma.category.create({
    data: { clinicId: clinic.id, name: `cat ${unique()}` },
  });
  const service = await prisma.service.create({
    data: {
      clinicId: clinic.id,
      categoryId: category.id,
      name: `svc ${unique()}`,
      kind: "CONSULTATION",
      pricingType: "FIXED",
      price: 200,
      durationMin: 30,
      isActive: true,
      bookable: true,
      branches: { create: { branchId } },
      doctors: { create: { doctorId: doctor.id } },
    },
  });
  const day = new Date(Date.now() + 24 * 60 * 60_000).toISOString().slice(0, 10);
  const slot = await prisma.slot.create({
    data: {
      doctorId: doctor.id,
      clinicId: clinic.id,
      branchId,
      date: new Date(day),
      startTime: new Date(`${day}T10:00:00Z`),
      endTime: new Date(`${day}T10:30:00Z`),
    },
  });
  return { doctor, service, slot };
}

/** A doctor who can sign in, with one visit booked by a new patient, tomorrow. */
export async function makeDoctorVisit(clinic: TestClinic, branchId = clinic.branchA.id) {
  const [made, login, patient] = await Promise.all([
    makeBookableSlot(clinic, branchId),
    makeMember(clinic.id, { role: "DOCTOR" }),
    makeMember(clinic.id, { role: "PATIENT" }),
  ]);
  const { doctor, service, slot } = made;
  await prisma.doctor.update({ where: { id: doctor.id }, data: { profileId: login.id } });
  const visit = await prisma.appointment.create({
    data: {
      clinicId: clinic.id,
      doctorId: doctor.id,
      patientId: patient.id,
      branchId,
      slotId: slot.id,
      status: "CONFIRMED",
      items: {
        create: {
          clinicId: clinic.id,
          serviceId: service.id,
          serviceName: service.name,
          durationMin: 30,
          unitPrice: 200,
          total: 200,
        },
      },
    },
    include: { items: true },
  });
  await prisma.slot.update({ where: { id: slot.id }, data: { heldById: visit.id } });
  return { ...made, login: login.id, patient, visit };
}

/** A text question of the clinic's health profile. */
export async function makeHealthQuestion(
  clinicId: string,
  data: { audience?: "PATIENT" | "STAFF"; required?: boolean } = {}
) {
  const section = await prisma.healthProfileSection.create({
    data: { clinicId, title: `section ${unique()}` },
  });
  return prisma.healthProfileQuestion.create({
    data: { clinicId, sectionId: section.id, label: `question ${unique()}`, type: "TEXT", ...data },
  });
}

/** Has the doctor see patients tomorrow without fixed times: by number, at most `cap`. */
export function makeQueueDay(clinic: TestClinic, doctorId: string, cap = 2) {
  const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
  const tomorrow = new Date(Date.now() + 24 * 60 * 60_000);
  return prisma.availabilityRule.create({
    data: {
      clinicId: clinic.id,
      doctorId,
      branchId: clinic.branchA.id,
      dayOfWeek: days[tomorrow.getUTCDay()],
      startTime: "10:00",
      endTime: "20:00",
      mode: "ORDER_BASED",
      estimatedDurationMin: 30,
      dailyCap: cap,
    },
  });
}

export async function closeDb() {
  await prisma.$disconnect();
}
