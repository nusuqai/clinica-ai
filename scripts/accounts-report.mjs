/**
 * Before the "accounts per clinic" migration: who it will split, and how many
 * records will move. It only reads: the database itself refuses writes from it.
 *
 *   npm run accounts:report:dev               # counts, no personal details
 *   npm run accounts:report:dev -- --names    # also names and emails
 */
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const NAMES = process.argv.includes("--names");
const MIGRATION = new URL(
  "../packages/db/prisma/migrations/20261223000001_accounts_per_clinic/migration.sql",
  import.meta.url
);
// Columns that hold a person's id without a foreign key: the migration's own list.
const listed = [...readFileSync(MIGRATION, "utf8").matchAll(/\('(public\.\w+)', '(\w+)'\)/g)];

const prisma = new PrismaClient();

async function report(db) {
  await db.$executeRawUnsafe("SET TRANSACTION READ ONLY");
  const [{ done }] = await db.$queryRawUnsafe(
    `SELECT to_regclass('public.users') IS NOT NULL AS done`
  );
  if (done) return console.log("Already migrated: every account belongs to one clinic.");

  const keys = await db.$queryRawUnsafe(`
    SELECT c.conrelid::regclass::text AS tbl, a.attname::text AS col
    FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
    WHERE c.contype = 'f' AND c.confrelid = 'public.profiles'::regclass
      AND c.conrelid <> 'public.clinic_requests'::regclass`);
  const columns = [...keys, ...listed.map(([, tbl, col]) => ({ tbl, col }))];
  const uses = columns
    .map(({ tbl, col }) => `SELECT "${col}" AS person, "clinicId" AS clinic FROM ${tbl}`)
    .join(" UNION ALL ");

  // One row per person per clinic, the clinic they keep their id at first.
  const rows = await db.$queryRawUnsafe(`
    SELECT p.id, p."fullName" AS name, p."isPlatformAdmin" AS admin, u.email,
           c.name AS clinic, m.role::text AS role, x.records::int AS records
    FROM (SELECT person, clinic, count(*) AS records FROM (${uses}) all_uses
          WHERE person IS NOT NULL GROUP BY person, clinic) x
    JOIN public.profiles p ON p.id = x.person
    JOIN public.clinics c ON c.id = x.clinic
    LEFT JOIN auth.users u ON u.id = p.id
    LEFT JOIN public.clinic_members m ON m."userId" = p.id AND m."clinicId" = x.clinic
    WHERE NOT p."isPlatformAdmin" OR m.id IS NOT NULL
    ORDER BY p.id, m."createdAt" NULLS LAST, x.clinic`);
  const [totals] = await db.$queryRawUnsafe(`
    SELECT count(*)::int AS people,
           count(*) FILTER (WHERE p."isPlatformAdmin")::int AS admins,
           count(*) FILTER (WHERE u.email LIKE '%@wa.local')::int AS whatsapp,
           count(*) FILTER (WHERE u.id IS NULL OR u.email_confirmed_at IS NULL)::int AS unconfirmed
    FROM public.profiles p LEFT JOIN auth.users u ON u.id = p.id`);

  const people = new Map();
  for (const r of rows) people.set(r.id, [...(people.get(r.id) ?? []), r]);
  // A platform admin keeps their own account at no clinic, so all of theirs are new.
  const split = [...people.values()].filter((clinics) => clinics.length > 1 || clinics[0].admin);
  const isNew = (r, i) => r.admin || i > 0;
  const moved = split.flatMap((clinics) => clinics.filter(isNew));
  const nowhere =
    totals.people - totals.admins - [...people.values()].filter((c) => !c[0].admin).length;

  console.log(`People today:                        ${totals.people}`);
  console.log(`  platform admins:                   ${totals.admins}`);
  console.log(`  WhatsApp only (no login):          ${totals.whatsapp}`);
  console.log(`  never confirmed (lose the login):  ${totals.unconfirmed}`);
  console.log(`  at no clinic (can't sign in):      ${nowhere}`);
  console.log(`People to split:                     ${split.length}`);
  console.log(`New accounts:                        ${moved.length}`);
  console.log(`Records moving to a new account:     ${moved.reduce((n, r) => n + r.records, 0)}`);
  for (const [n, clinics] of split.entries()) {
    const { name, email, admin } = clinics[0];
    const who = NAMES ? `${name} <${email ?? "no email"}>` : `Person ${n + 1}`;
    console.log(`\n${who}${admin ? " (platform admin)" : ""}`);
    clinics.forEach((r, i) => {
      const account = isNew(r, i) ? "new account" : "keeps account";
      console.log(
        `  ${account.padEnd(14)} ${r.clinic}: ${r.role ?? "not a member"}, ${r.records} records`
      );
    });
  }
}

try {
  await prisma.$transaction(report, { timeout: 60_000 });
} finally {
  await prisma.$disconnect();
}
