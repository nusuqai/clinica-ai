-- CreateEnum
CREATE TYPE "SiteStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- AlterTable
ALTER TABLE "clinics" ADD COLUMN     "legacyLanding" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "doctors" ADD COLUMN     "photoUrl" TEXT;

-- AlterTable
ALTER TABLE "services" ADD COLUMN     "imageUrl" TEXT;

-- CreateTable
CREATE TABLE "clinic_sites" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "status" "SiteStatus" NOT NULL DEFAULT 'DRAFT',
    "templateKey" TEXT NOT NULL,
    "draft" JSONB NOT NULL,
    "published" JSONB,
    "publishedAt" TIMESTAMP(3),
    "previewToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_sites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_site_versions" (
    "id" UUID NOT NULL,
    "siteId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "document" JSONB NOT NULL,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_site_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_faqs" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "question" JSONB NOT NULL,
    "answer" JSONB NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_faqs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_testimonials" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "authorName" TEXT NOT NULL,
    "authorNote" JSONB,
    "quote" JSONB NOT NULL,
    "rating" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_testimonials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_media" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "path" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "alt" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "site_media_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clinic_sites_clinicId_key" ON "clinic_sites"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_sites_previewToken_key" ON "clinic_sites"("previewToken");

-- CreateIndex
CREATE INDEX "clinic_site_versions_clinicId_idx" ON "clinic_site_versions"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_site_versions_siteId_number_key" ON "clinic_site_versions"("siteId", "number");

-- CreateIndex
CREATE INDEX "clinic_faqs_clinicId_sortOrder_idx" ON "clinic_faqs"("clinicId", "sortOrder");

-- CreateIndex
CREATE INDEX "clinic_testimonials_clinicId_sortOrder_idx" ON "clinic_testimonials"("clinicId", "sortOrder");

-- CreateIndex
CREATE INDEX "site_media_clinicId_createdAt_idx" ON "site_media"("clinicId", "createdAt");

-- AddForeignKey
ALTER TABLE "clinic_sites" ADD CONSTRAINT "clinic_sites_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_site_versions" ADD CONSTRAINT "clinic_site_versions_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "clinic_sites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_site_versions" ADD CONSTRAINT "clinic_site_versions_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_faqs" ADD CONSTRAINT "clinic_faqs_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_testimonials" ADD CONSTRAINT "clinic_testimonials_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_media" ADD CONSTRAINT "site_media_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Clinics that exist today keep the shared landing page until their own site
-- is published; clinics created from now on start with the under-construction page.
UPDATE "clinics" SET "legacyLanding" = true;
