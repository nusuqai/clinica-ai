-- Per-clinic AI instructions (about / rules / restrictions / workflow / special
-- cases), edited by the platform team and injected into the agent's system
-- prompt after the platform's general rules. One optional row per clinic.

-- CreateTable
CREATE TABLE "clinic_ai_profiles" (
    "clinicId" UUID NOT NULL,
    "about" TEXT NOT NULL DEFAULT '',
    "rules" TEXT NOT NULL DEFAULT '',
    "restrictions" TEXT NOT NULL DEFAULT '',
    "workflow" TEXT NOT NULL DEFAULT '',
    "specialCases" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_ai_profiles_pkey" PRIMARY KEY ("clinicId")
);

-- AddForeignKey
ALTER TABLE "clinic_ai_profiles" ADD CONSTRAINT "clinic_ai_profiles_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Server-only table: Prisma (table owner) reads it; browsers never do.
ALTER TABLE public.clinic_ai_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.clinic_ai_profiles FROM anon, authenticated;
