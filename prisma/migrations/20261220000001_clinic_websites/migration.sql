-- Clinic websites (docs/website-builder.md): saved designs, their history and media,
-- and the public records a website shows. Only adds; nothing existing changes.

-- CreateEnum
CREATE TYPE "WebsiteMediaKind" AS ENUM ('IMAGE', 'VIDEO');

-- CreateEnum
CREATE TYPE "ReviewSource" AS ENUM ('GOOGLE', 'FACEBOOK', 'INSTAGRAM', 'WHATSAPP', 'DIRECT');

-- AlterTable
ALTER TABLE "clinics" ADD COLUMN     "email" TEXT,
ADD COLUMN     "tagline" TEXT;

-- AlterTable
ALTER TABLE "doctors" ADD COLUMN     "photoUrl" TEXT,
ADD COLUMN     "slug" TEXT;

-- AlterTable
ALTER TABLE "specialties" ADD COLUMN     "concerns" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "description" TEXT,
ADD COLUMN     "icon" TEXT,
ADD COLUMN     "imageUrl" TEXT;

-- AlterTable
ALTER TABLE "catalog_categories" ADD COLUMN     "specialtyId" UUID;

-- AlterTable
ALTER TABLE "services" ADD COLUMN     "details" TEXT,
ADD COLUMN     "imageUrl" TEXT,
ADD COLUMN     "slug" TEXT;

-- CreateTable
CREATE TABLE "websites" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "draft" JSONB NOT NULL,
    "draftRevision" INTEGER NOT NULL DEFAULT 1,
    "draftUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedId" UUID,
    "previewKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "websites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_versions" (
    "id" UUID NOT NULL,
    "websiteId" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "content" JSONB NOT NULL,
    "publishedById" UUID,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_redirects" (
    "id" UUID NOT NULL,
    "websiteId" UUID NOT NULL,
    "fromPath" TEXT NOT NULL,
    "toPath" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_redirects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_media" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "kind" "WebsiteMediaKind" NOT NULL,
    "url" TEXT NOT NULL,
    "path" TEXT,
    "alt" TEXT NOT NULL DEFAULT '',
    "width" INTEGER,
    "height" INTEGER,
    "sizeBytes" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_domains" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "domain" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_domains_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_reviews" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "author" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "rating" INTEGER NOT NULL DEFAULT 5,
    "source" "ReviewSource" NOT NULL DEFAULT 'DIRECT',
    "url" TEXT,
    "photoUrl" TEXT,
    "serviceId" UUID,
    "doctorId" UUID,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_ratings" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "source" "ReviewSource" NOT NULL,
    "average" DECIMAL(2,1) NOT NULL,
    "count" INTEGER NOT NULL,
    "url" TEXT,

    CONSTRAINT "clinic_ratings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_cases" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "beforeUrl" TEXT NOT NULL,
    "afterUrl" TEXT NOT NULL,
    "serviceId" UUID,
    "doctorId" UUID,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_faqs" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "serviceId" UUID,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_faqs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "websites_clinicId_key" ON "websites"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "websites_publishedId_key" ON "websites"("publishedId");

-- CreateIndex
CREATE UNIQUE INDEX "website_versions_websiteId_number_key" ON "website_versions"("websiteId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "website_redirects_websiteId_fromPath_key" ON "website_redirects"("websiteId", "fromPath");

-- CreateIndex
CREATE UNIQUE INDEX "website_media_clinicId_url_key" ON "website_media"("clinicId", "url");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_domains_domain_key" ON "clinic_domains"("domain");

-- CreateIndex
CREATE INDEX "clinic_domains_clinicId_idx" ON "clinic_domains"("clinicId");

-- CreateIndex
CREATE INDEX "clinic_reviews_clinicId_idx" ON "clinic_reviews"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_ratings_clinicId_source_key" ON "clinic_ratings"("clinicId", "source");

-- CreateIndex
CREATE INDEX "clinic_cases_clinicId_idx" ON "clinic_cases"("clinicId");

-- CreateIndex
CREATE INDEX "clinic_faqs_clinicId_idx" ON "clinic_faqs"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "doctors_clinicId_slug_key" ON "doctors"("clinicId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "services_clinicId_slug_key" ON "services"("clinicId", "slug");

-- AddForeignKey
ALTER TABLE "catalog_categories" ADD CONSTRAINT "catalog_categories_specialtyId_fkey" FOREIGN KEY ("specialtyId") REFERENCES "specialties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "websites" ADD CONSTRAINT "websites_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "websites" ADD CONSTRAINT "websites_publishedId_fkey" FOREIGN KEY ("publishedId") REFERENCES "website_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_versions" ADD CONSTRAINT "website_versions_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_versions" ADD CONSTRAINT "website_versions_publishedById_fkey" FOREIGN KEY ("publishedById") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_redirects" ADD CONSTRAINT "website_redirects_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_media" ADD CONSTRAINT "website_media_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_domains" ADD CONSTRAINT "clinic_domains_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_reviews" ADD CONSTRAINT "clinic_reviews_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_reviews" ADD CONSTRAINT "clinic_reviews_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_reviews" ADD CONSTRAINT "clinic_reviews_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_ratings" ADD CONSTRAINT "clinic_ratings_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_cases" ADD CONSTRAINT "clinic_cases_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_cases" ADD CONSTRAINT "clinic_cases_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_cases" ADD CONSTRAINT "clinic_cases_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_faqs" ADD CONSTRAINT "clinic_faqs_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_faqs" ADD CONSTRAINT "clinic_faqs_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Server-only tables: Prisma (table owner) reads them; browsers never do.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'websites', 'website_versions', 'website_redirects', 'website_media',
    'clinic_domains', 'clinic_reviews', 'clinic_ratings', 'clinic_cases', 'clinic_faqs'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated', t);
    END IF;
  END LOOP;
END $$;
