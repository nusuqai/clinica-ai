-- Accounts move out of Supabase Auth into our own tables, and become PER CLINIC:
-- the same person at two clinics is two users (docs/auth.md).
--
-- Run it with the site stopped, together with deploying the version that uses it:
-- the previous version can't sign anyone in or create anyone afterwards. Check who
-- will be split first with `npm run accounts:report`.
--
-- One transaction. If any check at the end fails, nothing changes.
-- `auth.users` is only read; it stays as it was.

BEGIN;

-- CreateEnum
CREATE TYPE "AuthTokenKind" AS ENUM ('PASSWORD', 'EMAIL_CHANGE');

-- DropIndex
DROP INDEX "profiles_phone_key";

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "clinicId" UUID;

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "clinicId" UUID,
    "email" TEXT,
    "passwordHash" TEXT,
    "emailConfirmedAt" TIMESTAMP(3),
    "lastSignInAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_tokens" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "kind" "AuthTokenKind" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "newEmail" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pending_signups" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pending_signups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_throttles" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auth_throttles_pkey" PRIMARY KEY ("key")
);

-- ─── Off Supabase Auth ───────────────────────────────────────────────────────

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
ALTER TABLE "profiles" DROP CONSTRAINT IF EXISTS "profiles_id_fkey";

-- ─── Who is known at which clinic ────────────────────────────────────────────

-- Every column holding a person's id, in tables that belong to a clinic.
CREATE TEMP TABLE person_columns ON COMMIT DROP AS
SELECT c.conrelid::regclass AS tbl, a.attname::text AS col
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
WHERE c.contype = 'f' AND c.confrelid = 'public.profiles'::regclass
  -- Reviewed by platform admins, who are never split.
  AND c.conrelid <> 'public.clinic_requests'::regclass
UNION ALL
-- The same, without a foreign key.
SELECT v.tbl::regclass, v.col
FROM (VALUES
  ('public.patient_packages', 'soldById'),
  ('public.patient_packages', 'paidConfirmedById'),
  ('public.package_ledger', 'createdById'),
  ('public.offers', 'createdById'),
  ('public.appointment_items', 'preCheckDecidedById'),
  ('public.ai_unit_ledger', 'actorId'),
  ('public.operations', 'createdById'),
  ('public.operation_checklist_items', 'doneById'),
  ('public.operation_payments', 'createdById')
) AS v(tbl, col);

CREATE TEMP TABLE person_clinics (person uuid, clinic uuid) ON COMMIT DROP;

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM person_columns LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_attribute
      WHERE attrelid = r.tbl AND attname = 'clinicId' AND attnotnull AND NOT attisdropped
    ) THEN
      RAISE EXCEPTION '% has no clinic of its own: say how to split it', r.tbl;
    END IF;
    EXECUTE format(
      'INSERT INTO person_clinics SELECT DISTINCT t.%I, t."clinicId" FROM %s t
       JOIN public.profiles p ON p.id = t.%I', r.col, r.tbl, r.col);
  END LOOP;
END $$;

-- One row per future account. A person keeps their id at the clinic they joined
-- first. Platform admins keep theirs at no clinic: only the clinics they are
-- really members of get an account, not those they merely worked in.
CREATE TEMP TABLE accounts ON COMMIT DROP AS
SELECT x.person, x.clinic, x.keeps,
       CASE WHEN x.keeps THEN x.person ELSE gen_random_uuid() END AS id
FROM (
  SELECT pc.person, pc.clinic,
         NOT p."isPlatformAdmin" AND row_number() OVER (
           PARTITION BY pc.person ORDER BY m."createdAt" NULLS LAST, pc.clinic
         ) = 1 AS keeps
  FROM (SELECT DISTINCT person, clinic FROM person_clinics) pc
  JOIN public.profiles p ON p.id = pc.person
  LEFT JOIN public.clinic_members m ON m."userId" = pc.person AND m."clinicId" = pc.clinic
  WHERE NOT p."isPlatformAdmin" OR m.id IS NOT NULL
) x;

-- ─── Create the accounts ─────────────────────────────────────────────────────

-- The login each person has today. None for WhatsApp placeholders, nor for
-- sign-ups whose email was never confirmed (it may not be theirs).
CREATE TEMP TABLE logins ON COMMIT DROP AS
SELECT p.id AS person,
       CASE WHEN ok THEN lower(u.email) END AS email,
       CASE WHEN ok THEN NULLIF(u.encrypted_password, '') END AS password_hash,
       CASE WHEN ok THEN u.email_confirmed_at AT TIME ZONE 'UTC' END AS confirmed_at,
       u.last_sign_in_at AT TIME ZONE 'UTC' AS last_sign_in_at,
       COALESCE(u.created_at AT TIME ZONE 'UTC', p."createdAt") AS created_at
FROM public.profiles p
LEFT JOIN auth.users u ON u.id = p.id
CROSS JOIN LATERAL (
  SELECT u.email_confirmed_at IS NOT NULL AND lower(u.email) NOT LIKE '%@wa.local' AS ok
) c;

INSERT INTO "users" ("id", "clinicId", "email", "passwordHash", "emailConfirmedAt",
                     "lastSignInAt", "createdAt", "updatedAt")
SELECT p.id, a.clinic, l.email, l.password_hash, l.confirmed_at, l.last_sign_in_at,
       l.created_at, now() AT TIME ZONE 'UTC'
FROM public.profiles p
JOIN logins l ON l.person = p.id
LEFT JOIN accounts a ON a.person = p.id AND a.keeps
UNION ALL
SELECT a.id, a.clinic, l.email, l.password_hash, l.confirmed_at, l.last_sign_in_at,
       l.created_at, now() AT TIME ZONE 'UTC'
FROM accounts a
JOIN logins l ON l.person = a.person
WHERE NOT a.keeps;

UPDATE public.profiles p SET "clinicId" = a.clinic
FROM accounts a WHERE a.person = p.id AND a.keeps;

INSERT INTO public.profiles ("id", "clinicId", "fullName", "phone", "avatarUrl",
                             "isPlatformAdmin", "createdAt", "updatedAt")
SELECT a.id, a.clinic, p."fullName", p.phone, p."avatarUrl", false,
       p."createdAt", now() AT TIME ZONE 'UTC'
FROM accounts a
JOIN public.profiles p ON p.id = a.person
WHERE NOT a.keeps;

-- ─── Move each clinic's records to that clinic's account ─────────────────────

DO $$
DECLARE r record; wrong bigint;
BEGIN
  FOR r IN SELECT * FROM person_columns LOOP
    EXECUTE format(
      'UPDATE %s t SET %I = a.id FROM accounts a
       WHERE NOT a.keeps AND t.%I = a.person AND t."clinicId" = a.clinic',
      r.tbl, r.col, r.col);
  END LOOP;

  -- Nothing may point at another clinic's account any more.
  FOR r IN SELECT * FROM person_columns LOOP
    EXECUTE format(
      'SELECT count(*) FROM %s t JOIN public.profiles p ON p.id = t.%I
       WHERE p."clinicId" IS DISTINCT FROM t."clinicId" AND NOT p."isPlatformAdmin"',
      r.tbl, r.col) INTO wrong;
    IF wrong > 0 THEN
      RAISE EXCEPTION '%.%: % rows still point at another clinic''s account', r.tbl, r.col, wrong;
    END IF;
  END LOOP;

  SELECT count(*) INTO wrong
  FROM public.clinic_members m JOIN "users" u ON u.id = m."userId"
  WHERE u."clinicId" IS DISTINCT FROM m."clinicId";
  IF wrong > 0 THEN
    RAISE EXCEPTION '% memberships belong to another clinic''s account', wrong;
  END IF;
END $$;

-- ─── Constraints ─────────────────────────────────────────────────────────────

-- DropTable
DROP TABLE "otp_requests";

-- CreateIndex
CREATE UNIQUE INDEX "users_clinicId_email_key" ON "users"("clinicId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_tokenHash_key" ON "user_sessions"("tokenHash");

-- CreateIndex
CREATE INDEX "user_sessions_userId_idx" ON "user_sessions"("userId");

-- CreateIndex
CREATE INDEX "user_sessions_expiresAt_idx" ON "user_sessions"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "auth_tokens_tokenHash_key" ON "auth_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "auth_tokens_userId_idx" ON "auth_tokens"("userId");

-- CreateIndex
CREATE INDEX "auth_tokens_expiresAt_idx" ON "auth_tokens"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "pending_signups_tokenHash_key" ON "pending_signups"("tokenHash");

-- CreateIndex
CREATE INDEX "pending_signups_clinicId_email_idx" ON "pending_signups"("clinicId", "email");

-- CreateIndex
CREATE INDEX "pending_signups_expiresAt_idx" ON "pending_signups"("expiresAt");

-- CreateIndex
CREATE INDEX "auth_throttles_resetAt_idx" ON "auth_throttles"("resetAt");

-- CreateIndex
CREATE UNIQUE INDEX "profiles_clinicId_phone_key" ON "profiles"("clinicId", "phone");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pending_signups" ADD CONSTRAINT "pending_signups_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Server-only: lock the new tables away from Supabase's public API roles, which
-- exist only while the database is hosted there. `users` holds password hashes.
DO $$
DECLARE t text; api_role text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users', 'user_sessions', 'auth_tokens', 'pending_signups', 'auth_throttles'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %I', t, api_role);
      END IF;
    END LOOP;
  END LOOP;
END $$;

COMMIT;
