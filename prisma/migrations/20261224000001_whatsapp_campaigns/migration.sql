-- CreateEnum
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'RUNNING', 'PAUSED', 'FINISHED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CampaignNumberStatus" AS ENUM ('WAITING', 'SENDING', 'PAUSED', 'DONE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CampaignPauseReason" AS ENUM ('DISCONNECTED', 'FAILURES', 'UNITS_OUT', 'TEMPLATE_PAUSED');

-- CreateEnum
CREATE TYPE "CampaignRecipientStatus" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED', 'SKIPPED', 'PAUSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CampaignSkipReason" AS ENUM ('OPTED_OUT', 'RECENT', 'OTHER_CAMPAIGN', 'NOT_ON_WHATSAPP', 'INVALID');

-- CreateEnum
CREATE TYPE "CampaignRecipientSource" AS ENUM ('CONTACT', 'PASTED');

-- CreateEnum
CREATE TYPE "MarketingOptOutSource" AS ENUM ('KEYWORD', 'META', 'STAFF');

-- AlterEnum
ALTER TYPE "AiUsageKind" ADD VALUE 'CAMPAIGN';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "MessageDelivery" ADD VALUE 'DELIVERED';
ALTER TYPE "MessageDelivery" ADD VALUE 'READ';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "StaffEvent" ADD VALUE 'CAMPAIGN_FINISHED';
ALTER TYPE "StaffEvent" ADD VALUE 'CAMPAIGN_PAUSED';
ALTER TYPE "StaffEvent" ADD VALUE 'CAMPAIGN_NEEDS_ACTION';

-- AlterTable
ALTER TABLE "clinic_members" ADD COLUMN     "homeBranchId" UUID,
ADD COLUMN     "homeBranchManual" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "campaignRecipientId" UUID;

-- AlterTable
ALTER TABLE "clinic_ai_credits" ADD COLUMN     "campaignUnitPrice" DECIMAL(6,2) NOT NULL DEFAULT 1,
ADD COLUMN     "replyUnitPrice" DECIMAL(6,2) NOT NULL DEFAULT 1,
ADD COLUMN     "staffReplyUnitPrice" DECIMAL(6,2) NOT NULL DEFAULT 1,
ALTER COLUMN "unitBalance" SET DEFAULT 0,
ALTER COLUMN "unitBalance" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "ai_usage_logs" ALTER COLUMN "unitsCharged" SET DEFAULT 0,
ALTER COLUMN "unitsCharged" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "ai_unit_ledger" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "balanceAfter" SET DATA TYPE DECIMAL(12,2);

-- CreateTable
CREATE TABLE "meta_message_rates" (
    "callingCode" TEXT NOT NULL,
    "countryName" TEXT NOT NULL,
    "marketingRate" DECIMAL(10,4) NOT NULL,
    "utilityRate" DECIMAL(10,4) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meta_message_rates_pkey" PRIMARY KEY ("callingCode")
);

-- CreateTable
CREATE TABLE "campaigns" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "provider" "WhatsappProvider" NOT NULL,
    "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "texts" TEXT[],
    "mediaPath" TEXT,
    "mediaKind" TEXT,
    "mediaMime" TEXT,
    "mediaName" TEXT,
    "templateName" TEXT,
    "templateLanguage" TEXT,
    "templateCategory" TEXT,
    "templateValues" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "templateBody" TEXT,
    "appendOptOutLine" BOOLEAN NOT NULL DEFAULT true,
    "includeOptedOut" BOOLEAN NOT NULL DEFAULT false,
    "gapMinSec" INTEGER NOT NULL DEFAULT 30,
    "gapMaxSec" INTEGER NOT NULL DEFAULT 90,
    "dailyCap" INTEGER NOT NULL DEFAULT 200,
    "hoursEnabled" BOOLEAN NOT NULL DEFAULT true,
    "hoursStart" TEXT DEFAULT '10:00',
    "hoursEnd" TEXT DEFAULT '21:00',
    "cooldownDays" INTEGER NOT NULL DEFAULT 3,
    "attributionDays" INTEGER NOT NULL DEFAULT 7,
    "scheduledAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "pausedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign_numbers" (
    "campaignId" UUID NOT NULL,
    "whatsappConfigId" UUID NOT NULL,
    "status" "CampaignNumberStatus" NOT NULL DEFAULT 'WAITING',
    "pausedReason" "CampaignPauseReason",
    "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
    "nextSendAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "campaign_numbers_pkey" PRIMARY KEY ("campaignId","whatsappConfigId")
);

-- CreateTable
CREATE TABLE "campaign_recipients" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "campaignId" UUID NOT NULL,
    "whatsappConfigId" UUID NOT NULL,
    "phone" TEXT NOT NULL,
    "name" TEXT,
    "source" "CampaignRecipientSource" NOT NULL,
    "profileId" UUID,
    "conversationId" UUID,
    "status" "CampaignRecipientStatus" NOT NULL DEFAULT 'PENDING',
    "skipReason" "CampaignSkipReason",
    "textIndex" INTEGER,
    "usedTemplate" BOOLEAN NOT NULL DEFAULT false,
    "messageId" UUID,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "retryAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "repliedAt" TIMESTAMP(3),
    "unitsCharged" DECIMAL(12,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campaign_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_opt_outs" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "phone" TEXT NOT NULL,
    "source" "MarketingOptOutSource" NOT NULL,
    "campaignId" UUID,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "marketing_opt_outs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "campaigns_clinicId_createdAt_idx" ON "campaigns"("clinicId", "createdAt");

-- CreateIndex
CREATE INDEX "campaigns_status_scheduledAt_idx" ON "campaigns"("status", "scheduledAt");

-- CreateIndex
CREATE INDEX "campaign_numbers_whatsappConfigId_status_idx" ON "campaign_numbers"("whatsappConfigId", "status");

-- CreateIndex
CREATE INDEX "campaign_numbers_status_nextSendAt_idx" ON "campaign_numbers"("status", "nextSendAt");

-- CreateIndex
CREATE UNIQUE INDEX "campaign_recipients_messageId_key" ON "campaign_recipients"("messageId");

-- CreateIndex
CREATE INDEX "campaign_recipients_campaignId_whatsappConfigId_status_idx" ON "campaign_recipients"("campaignId", "whatsappConfigId", "status");

-- CreateIndex
CREATE INDEX "campaign_recipients_clinicId_phone_sentAt_idx" ON "campaign_recipients"("clinicId", "phone", "sentAt");

-- CreateIndex
CREATE INDEX "campaign_recipients_clinicId_status_idx" ON "campaign_recipients"("clinicId", "status");

-- CreateIndex
CREATE INDEX "campaign_recipients_profileId_idx" ON "campaign_recipients"("profileId");

-- CreateIndex
CREATE INDEX "campaign_recipients_conversationId_idx" ON "campaign_recipients"("conversationId");

-- CreateIndex
CREATE UNIQUE INDEX "campaign_recipients_campaignId_phone_key" ON "campaign_recipients"("campaignId", "phone");

-- CreateIndex
CREATE INDEX "marketing_opt_outs_campaignId_idx" ON "marketing_opt_outs"("campaignId");

-- CreateIndex
CREATE UNIQUE INDEX "marketing_opt_outs_clinicId_phone_key" ON "marketing_opt_outs"("clinicId", "phone");

-- CreateIndex
CREATE INDEX "clinic_members_homeBranchId_idx" ON "clinic_members"("homeBranchId");

-- CreateIndex
CREATE INDEX "appointments_campaignRecipientId_idx" ON "appointments"("campaignRecipientId");

-- AddForeignKey
ALTER TABLE "clinic_members" ADD CONSTRAINT "clinic_members_homeBranchId_fkey" FOREIGN KEY ("homeBranchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_campaignRecipientId_fkey" FOREIGN KEY ("campaignRecipientId") REFERENCES "campaign_recipients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_numbers" ADD CONSTRAINT "campaign_numbers_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_numbers" ADD CONSTRAINT "campaign_numbers_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_recipients" ADD CONSTRAINT "campaign_recipients_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_recipients" ADD CONSTRAINT "campaign_recipients_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_recipients" ADD CONSTRAINT "campaign_recipients_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_recipients" ADD CONSTRAINT "campaign_recipients_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_recipients" ADD CONSTRAINT "campaign_recipients_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_recipients" ADD CONSTRAINT "campaign_recipients_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_opt_outs" ADD CONSTRAINT "marketing_opt_outs_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_opt_outs" ADD CONSTRAINT "marketing_opt_outs_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_opt_outs" ADD CONSTRAINT "marketing_opt_outs_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

