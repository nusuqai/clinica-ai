/**
 * LOCAL DEMO ONLY: the demo medical center's team: one manager, and one
 * reception staff member per branch (limited to that branch). Same path as
 * "إضافة شخص للعيادة" on the platform clinic page. Run after
 * seed-demo-medical-center.ts. Accounts that already exist are skipped.
 *
 *   npx dotenv -e .env.local -- node scripts/run-ts.cjs scripts/seed-demo-team.ts
 */
import { prisma } from "@/lib/prisma";
import { createMemberWithPassword, seedDefaultClinicRoles } from "@/server/services/team";

const CLINIC_ID = "00000000-0000-0000-0000-000000000001";
const PASSWORD = "Test@20@20";
const STAFF_ROLE = "استقبال";

/** Branch name → staff login. */
const STAFF: { branch: string; fullName: string; email: string }[] = [
  { branch: "عيادة سمايل لطب الأسنان", fullName: "استقبال سمايل", email: "dental@shifa.test" },
  { branch: "عيادة جلو للجلدية والتجميل", fullName: "استقبال جلو", email: "derma@shifa.test" },
  { branch: "عيادة براعم لطب الأطفال", fullName: "استقبال براعم", email: "kids@shifa.test" },
  {
    branch: "عيادة حركة للعظام والعلاج الطبيعي",
    fullName: "استقبال حركة",
    email: "ortho@shifa.test",
  },
];

async function main() {
  const local = /127\.0\.0\.1|localhost/;
  if (
    !local.test(process.env.DATABASE_URL ?? "") ||
    !local.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")
  ) {
    throw new Error("Refusing: the database or Supabase URL is not local.");
  }

  await seedDefaultClinicRoles(CLINIC_ID);
  const role = await prisma.clinicRole.findFirst({
    where: { clinicId: CLINIC_ID, name: STAFF_ROLE },
    select: { id: true },
  });
  if (!role) throw new Error(`Role «${STAFF_ROLE}» not found.`);
  const branches = await prisma.branch.findMany({
    where: { clinicId: CLINIC_ID, isActive: true },
    select: { id: true, name: true },
  });

  const results: string[] = [];
  const admin = await createMemberWithPassword({
    clinicId: CLINIC_ID,
    fullName: "مدير مركز الشفاء",
    email: "manager@shifa.test",
    password: PASSWORD,
    assignment: { kind: "admin" },
  });
  results.push(`manager@shifa.test (manager): ${admin.ok ? "created" : admin.error}`);

  for (const s of STAFF) {
    const branch = branches.find((b) => b.name === s.branch);
    if (!branch)
      throw new Error(`Branch «${s.branch}» not found; run seed-demo-medical-center.ts first.`);
    const res = await createMemberWithPassword({
      clinicId: CLINIC_ID,
      fullName: s.fullName,
      email: s.email,
      password: PASSWORD,
      assignment: { kind: "role", roleId: role.id },
      branches: { all: false, branchIds: [branch.id] },
    });
    results.push(`${s.email} (staff, ${s.branch}): ${res.ok ? "created" : res.error}`);
  }
  console.log(results.join("\n"));
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
