-- The whole database, on plain Postgres. Replaces the 61 migrations of the Supabase
-- time (../../migrations-supabase), which can only run there.
--
-- Generated from schema.prisma, then the part at the end that Prisma can't describe.

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('PATIENT', 'DOCTOR', 'ADMIN', 'STAFF');

-- CreateEnum
CREATE TYPE "DayOfWeek" AS ENUM ('SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT');

-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "Channel" AS ENUM ('WEB', 'WHATSAPP');

-- CreateEnum
CREATE TYPE "SenderType" AS ENUM ('USER', 'ADMIN', 'AGENT');

-- CreateEnum
CREATE TYPE "ClinicRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AiUnitLedgerType" AS ENUM ('TOPUP', 'USAGE', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "AiUsageKind" AS ENUM ('REPLY', 'TRANSCRIPTION', 'TTS', 'EXTRACTION', 'STAFF_REPLY', 'MEMORY', 'CAMPAIGN');

-- CreateEnum
CREATE TYPE "PhoneType" AS ENUM ('LANDLINE', 'MOBILE', 'WHATSAPP');

-- CreateEnum
CREATE TYPE "DoctorTitle" AS ENUM ('DOCTOR', 'SPECIALIST', 'CONSULTANT', 'NURSE', 'TECHNICIAN', 'SPECIALIST_THERAPIST');

-- CreateEnum
CREATE TYPE "DoctorSex" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "ProcedureKind" AS ENUM ('EXAMINATION', 'LAB', 'IMAGING', 'SURGERY', 'THERAPY', 'OTHER');

-- CreateEnum
CREATE TYPE "SocialPlatform" AS ENUM ('FACEBOOK', 'INSTAGRAM', 'X', 'TIKTOK', 'YOUTUBE', 'WEBSITE', 'OTHER');

-- CreateEnum
CREATE TYPE "AppointmentTemplatePurpose" AS ENUM ('CONFIRM_REMINDER', 'FEEDBACK_REQUEST', 'FOLLOWUP_REMINDER', 'OPERATION_REMINDER', 'OPERATION_FOLLOWUP');

-- CreateEnum
CREATE TYPE "ClinicKind" AS ENUM ('CENTER', 'SOLO_DOCTOR');

-- CreateEnum
CREATE TYPE "ServiceKind" AS ENUM ('CONSULTATION', 'FOLLOW_UP', 'PROCEDURE', 'SESSION', 'TEST', 'OPERATION');

-- CreateEnum
CREATE TYPE "PricingType" AS ENUM ('FIXED', 'PER_UNIT', 'STARTING_FROM', 'TIERED', 'AFTER_SERVICE', 'FREE');

-- CreateEnum
CREATE TYPE "QueueCapType" AS ENUM ('NONE', 'PATIENTS', 'MINUTES');

-- CreateEnum
CREATE TYPE "PreCheckStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED');

-- CreateEnum
CREATE TYPE "CreditType" AS ENUM ('UNITS', 'SESSIONS');

-- CreateEnum
CREATE TYPE "PatientPackageStatus" AS ENUM ('ACTIVE', 'USED_UP', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PackagePaymentStatus" AS ENUM ('UNPAID', 'PAID');

-- CreateEnum
CREATE TYPE "PatientPackageSource" AS ENUM ('PURCHASE', 'OFFER');

-- CreateEnum
CREATE TYPE "PackageLedgerType" AS ENUM ('PURCHASE', 'RESERVE', 'RELEASE', 'CONSUME', 'ADJUST', 'EXTEND', 'EXPIRE', 'CANCEL');

-- CreateEnum
CREATE TYPE "OfferType" AS ENUM ('PERCENT_OFF', 'AMOUNT_OFF', 'FIXED_PRICE', 'BUY_X_GET_Y', 'BONUS_UNITS');

-- CreateEnum
CREATE TYPE "HistorySyncStatus" AS ENUM ('RUNNING', 'STOPPED', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "WhatsappProvider" AS ENUM ('META_CLOUD', 'EVOLUTION');

-- CreateEnum
CREATE TYPE "AiAgentScope" AS ENUM ('CLINIC', 'NUMBERS', 'RECEPTION', 'BRANCHES');

-- CreateEnum
CREATE TYPE "AiAgentBranchAccess" AS ENUM ('OWN_BRANCH', 'ALL_BRANCHES');

-- CreateEnum
CREATE TYPE "AuthTokenKind" AS ENUM ('PASSWORD', 'EMAIL_CHANGE');

-- CreateEnum
CREATE TYPE "AvailabilityMode" AS ENUM ('SLOT_BASED', 'ORDER_BASED', 'ARRIVAL_BASED', 'DAY_ONLY');

-- CreateEnum
CREATE TYPE "MessageDelivery" AS ENUM ('QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED');

-- CreateEnum
CREATE TYPE "ConversationProcessingStatus" AS ENUM ('IDLE', 'PENDING', 'PROCESSING', 'FAILED');

-- CreateEnum
CREATE TYPE "HealthQuestionType" AS ENUM ('TEXT', 'NUMBER', 'SELECT', 'BOOLEAN');

-- CreateEnum
CREATE TYPE "HealthQuestionAudience" AS ENUM ('PATIENT', 'STAFF');

-- CreateEnum
CREATE TYPE "HealthAnswerSource" AS ENUM ('PATIENT', 'STAFF', 'AGENT');

-- CreateEnum
CREATE TYPE "NoteVisibility" AS ENUM ('PRIVATE', 'CLINIC');

-- CreateEnum
CREATE TYPE "StaffAlertKind" AS ENUM ('ESCALATION', 'ASSIGNMENT');

-- CreateEnum
CREATE TYPE "ConversationKind" AS ENUM ('CUSTOMER', 'STAFF_ASSISTANT');

-- CreateEnum
CREATE TYPE "StaffEvent" AS ENUM ('AI_ESCALATION', 'COLLEAGUE_ESCALATION', 'ASSIGNMENT', 'REMINDER_DUE', 'NEW_BOOKING', 'PATIENT_CANCELLED', 'UNITS_LOW', 'UNITS_OUT', 'DAILY_REPORT', 'OPERATION_REQUEST', 'CAMPAIGN_FINISHED', 'CAMPAIGN_PAUSED', 'CAMPAIGN_NEEDS_ACTION');

-- CreateEnum
CREATE TYPE "DataReportCoverage" AS ENUM ('TODAY', 'YESTERDAY');

-- CreateEnum
CREATE TYPE "OperationStatus" AS ENUM ('REQUESTED', 'PREPARING', 'SCHEDULED', 'DONE', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OperationSource" AS ENUM ('PATIENT_AI', 'STAFF');

-- CreateEnum
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'RUNNING', 'PAUSED', 'FINISHED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CampaignNumberStatus" AS ENUM ('WAITING', 'SENDING', 'PAUSED', 'DONE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CampaignPauseReason" AS ENUM ('DISCONNECTED', 'FAILURES', 'UNITS_OUT', 'TEMPLATE_PAUSED');

-- CreateEnum
CREATE TYPE "CampaignRecipientStatus" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED', 'SKIPPED', 'PAUSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CampaignSkipReason" AS ENUM ('OPTED_OUT', 'RECENT', 'OTHER_CAMPAIGN', 'NOT_ON_WHATSAPP', 'INVALID', 'HIDDEN_NUMBER');

-- CreateEnum
CREATE TYPE "CampaignRecipientSource" AS ENUM ('CONTACT', 'PASTED');

-- CreateEnum
CREATE TYPE "MarketingOptOutSource" AS ENUM ('KEYWORD', 'META', 'STAFF', 'AI');

-- CreateTable
CREATE TABLE "clinics" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "logoUrl" TEXT,
    "primaryColor" TEXT,
    "accentColor" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Africa/Cairo',
    "debounceSeconds" INTEGER NOT NULL DEFAULT 15,
    "kind" "ClinicKind" NOT NULL DEFAULT 'CENTER',
    "maxServicesPerAppointment" INTEGER,
    "branchRouting" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "clinics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knowledge_docs" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_docs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branches" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "isMain" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "address" TEXT,
    "mapsUrl" TEXT,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "hasParking" BOOLEAN NOT NULL DEFAULT false,
    "parkingInfo" TEXT,
    "nearestLandmark" TEXT,
    "directions" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_phones" (
    "id" UUID NOT NULL,
    "branchId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "type" "PhoneType" NOT NULL,
    "number" TEXT NOT NULL,
    "label" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "branch_phones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_hours" (
    "id" UUID NOT NULL,
    "branchId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "dayOfWeek" "DayOfWeek" NOT NULL,
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "openTime" TEXT,
    "closeTime" TEXT,

    CONSTRAINT "branch_hours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_phones" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "type" "PhoneType" NOT NULL,
    "number" TEXT NOT NULL,
    "label" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "clinic_phones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_socials" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "platform" "SocialPlatform" NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "clinic_socials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whatsapp_configs" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "provider" "WhatsappProvider" NOT NULL DEFAULT 'META_CLOUD',
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "branchId" UUID,
    "phone" TEXT,
    "unlinkedAt" TIMESTAMP(3),
    "phoneNumberId" TEXT,
    "wabaId" TEXT,
    "accessTokenCipher" TEXT,
    "evolutionInstanceName" TEXT,
    "historyLinkedAt" TIMESTAMP(3),
    "historyReceived" INTEGER NOT NULL DEFAULT 0,
    "historyGrewAt" TIMESTAMP(3),
    "historyUploadedAt" TIMESTAMP(3),
    "webhookToken" TEXT NOT NULL,
    "verifyToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "whatsapp_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whatsapp_history_syncs" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "whatsappConfigId" UUID NOT NULL,
    "status" "HistorySyncStatus" NOT NULL,
    "runId" UUID NOT NULL,
    "since" TIMESTAMP(3) NOT NULL,
    "chats" JSONB,
    "totalChats" INTEGER NOT NULL DEFAULT 0,
    "nextIndex" INTEGER NOT NULL DEFAULT 0,
    "messagesImported" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "whatsapp_history_syncs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_members" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "role" "Role" NOT NULL,
    "clinicRoleId" UUID,
    "allBranches" BOOLEAN NOT NULL DEFAULT true,
    "assistantEnabled" BOOLEAN NOT NULL DEFAULT false,
    "homeBranchId" UUID,
    "homeBranchManual" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_member_branches" (
    "memberId" UUID NOT NULL,
    "branchId" UUID NOT NULL,

    CONSTRAINT "clinic_member_branches_pkey" PRIMARY KEY ("memberId","branchId")
);

-- CreateTable
CREATE TABLE "ai_agents" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "jobTitle" TEXT,
    "persona" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "alwaysOn" BOOLEAN NOT NULL DEFAULT false,
    "dailyUnitCap" INTEGER,
    "dailyUnitCapPerConversation" INTEGER,
    "scope" "AiAgentScope" NOT NULL DEFAULT 'CLINIC',
    "branchAccess" "AiAgentBranchAccess" NOT NULL DEFAULT 'OWN_BRANCH',
    "about" TEXT NOT NULL DEFAULT '',
    "rules" TEXT NOT NULL DEFAULT '',
    "restrictions" TEXT NOT NULL DEFAULT '',
    "workflow" TEXT NOT NULL DEFAULT '',
    "specialCases" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_agents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_agent_numbers" (
    "agentId" UUID NOT NULL,
    "whatsappConfigId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,

    CONSTRAINT "ai_agent_numbers_pkey" PRIMARY KEY ("agentId","whatsappConfigId")
);

-- CreateTable
CREATE TABLE "ai_agent_branches" (
    "agentId" UUID NOT NULL,
    "branchId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,

    CONSTRAINT "ai_agent_branches_pkey" PRIMARY KEY ("agentId","branchId")
);

-- CreateTable
CREATE TABLE "ai_agent_hours" (
    "id" UUID NOT NULL,
    "agentId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "dayOfWeek" "DayOfWeek" NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,

    CONSTRAINT "ai_agent_hours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_roles" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "permissions" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_requests" (
    "id" UUID NOT NULL,
    "requesterName" TEXT NOT NULL,
    "requesterEmail" TEXT NOT NULL,
    "requesterPhone" TEXT,
    "requestedClinicName" TEXT NOT NULL,
    "requestedSlug" TEXT,
    "note" TEXT,
    "status" "ClinicRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMP(3),
    "createdClinicId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_requests_pkey" PRIMARY KEY ("id")
);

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

-- CreateTable
CREATE TABLE "profiles" (
    "id" UUID NOT NULL,
    "clinicId" UUID,
    "fullName" TEXT NOT NULL,
    "phone" TEXT,
    "avatarUrl" TEXT,
    "isPlatformAdmin" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doctors" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "profileId" UUID,
    "specialtyId" UUID,
    "fullName" TEXT NOT NULL,
    "phone" TEXT,
    "title" "DoctorTitle",
    "sex" "DoctorSex",
    "qualifications" TEXT,
    "expertiseAreas" TEXT,
    "bio" TEXT,
    "yearsOfExperience" INTEGER,
    "requiresAdvanceBooking" BOOLEAN NOT NULL DEFAULT true,
    "acceptsChildren" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "doctors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "specialties" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "specialties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doctor_branches" (
    "doctorId" UUID NOT NULL,
    "branchId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,

    CONSTRAINT "doctor_branches_pkey" PRIMARY KEY ("doctorId","branchId")
);

-- CreateTable
CREATE TABLE "availability_rules" (
    "id" UUID NOT NULL,
    "doctorId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "branchId" UUID,
    "dayOfWeek" "DayOfWeek" NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "slotDurationMin" INTEGER NOT NULL DEFAULT 30,
    "mode" "AvailabilityMode" NOT NULL DEFAULT 'SLOT_BASED',
    "estimatedDurationMin" INTEGER,
    "capType" "QueueCapType" NOT NULL DEFAULT 'PATIENTS',
    "dailyCap" INTEGER,
    "dailyCapMinutes" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "referralOnly" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "generatedUntil" DATE,

    CONSTRAINT "availability_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doctor_day_queues" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "doctorId" UUID NOT NULL,
    "branchId" UUID,
    "ruleId" UUID,
    "date" DATE NOT NULL,
    "nextOrder" INTEGER NOT NULL DEFAULT 1,
    "nextArrival" INTEGER NOT NULL DEFAULT 1,
    "currentOrder" INTEGER NOT NULL DEFAULT 0,
    "serveNextOrder" INTEGER NOT NULL DEFAULT 1,
    "dailyCap" INTEGER,
    "capType" "QueueCapType" NOT NULL DEFAULT 'PATIENTS',
    "dailyCapMinutes" INTEGER,
    "bookedMinutes" INTEGER NOT NULL DEFAULT 0,
    "estimatedDurationMin" INTEGER,
    "trackCurrentOrder" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "doctor_day_queues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "slots" (
    "id" UUID NOT NULL,
    "doctorId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "branchId" UUID,
    "ruleId" UUID,
    "date" DATE NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "referralOnly" BOOLEAN NOT NULL DEFAULT false,
    "heldById" UUID,
    "blockedByOperationId" UUID,

    CONSTRAINT "slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "branchId" UUID,
    "patientId" UUID NOT NULL,
    "doctorId" UUID NOT NULL,
    "referredByDoctorId" UUID,
    "slotId" UUID,
    "ruleId" UUID,
    "queueId" UUID,
    "bookingDate" DATE,
    "orderNumber" INTEGER,
    "estimatedDurationMin" INTEGER,
    "arrivedAt" TIMESTAMP(3),
    "scheduledTime" TEXT,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'PENDING',
    "skippedAt" TIMESTAMP(3),
    "patientNotes" TEXT,
    "doctorNotes" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "reminderSentAt" TIMESTAMP(3),
    "feedbackRequestedAt" TIMESTAMP(3),
    "totalDurationMin" INTEGER,
    "estimatedTotal" DECIMAL(10,2),
    "finalTotal" DECIMAL(10,2),
    "campaignRecipientId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_categories" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "catalog_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "services" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "prepInstructions" TEXT,
    "agentNotes" TEXT,
    "kind" "ServiceKind" NOT NULL,
    "pricingType" "PricingType" NOT NULL,
    "price" DECIMAL(10,2),
    "unitLabel" TEXT,
    "minQuantity" INTEGER,
    "priceMin" DECIMAL(10,2),
    "priceMax" DECIMAL(10,2),
    "durationMin" INTEGER,
    "bookable" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "operationChecklist" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "postOpInstructions" TEXT,
    "preCheckServiceId" UUID,
    "preCheckFeeDeducted" BOOLEAN NOT NULL DEFAULT false,
    "allBranches" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_branches" (
    "serviceId" UUID NOT NULL,
    "branchId" UUID NOT NULL,
    "price" DECIMAL(10,2),

    CONSTRAINT "service_branches_pkey" PRIMARY KEY ("serviceId","branchId")
);

-- CreateTable
CREATE TABLE "service_price_tiers" (
    "id" UUID NOT NULL,
    "serviceId" UUID NOT NULL,
    "minQty" INTEGER NOT NULL,
    "maxQty" INTEGER,
    "price" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "service_price_tiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doctor_services" (
    "doctorId" UUID NOT NULL,
    "serviceId" UUID NOT NULL,
    "price" DECIMAL(10,2),
    "durationMin" INTEGER,

    CONSTRAINT "doctor_services_pkey" PRIMARY KEY ("doctorId","serviceId")
);

-- CreateTable
CREATE TABLE "rule_services" (
    "ruleId" UUID NOT NULL,
    "serviceId" UUID NOT NULL,

    CONSTRAINT "rule_services_pkey" PRIMARY KEY ("ruleId","serviceId")
);

-- CreateTable
CREATE TABLE "packages" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "terms" TEXT,
    "agentNotes" TEXT,
    "price" DECIMAL(10,2) NOT NULL,
    "validityDays" INTEGER NOT NULL,
    "allBranches" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "package_branches" (
    "packageId" UUID NOT NULL,
    "branchId" UUID NOT NULL,
    "price" DECIMAL(10,2),

    CONSTRAINT "package_branches_pkey" PRIMARY KEY ("packageId","branchId")
);

-- CreateTable
CREATE TABLE "package_items" (
    "id" UUID NOT NULL,
    "packageId" UUID NOT NULL,
    "creditType" "CreditType" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "categoryId" UUID,

    CONSTRAINT "package_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "package_item_services" (
    "packageItemId" UUID NOT NULL,
    "serviceId" UUID NOT NULL,

    CONSTRAINT "package_item_services_pkey" PRIMARY KEY ("packageItemId","serviceId")
);

-- CreateTable
CREATE TABLE "patient_packages" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "packageId" UUID,
    "branchId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "source" "PatientPackageSource" NOT NULL DEFAULT 'PURCHASE',
    "offerId" UUID,
    "basePrice" DECIMAL(10,2) NOT NULL,
    "pricePaid" DECIMAL(10,2) NOT NULL,
    "purchasedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "status" "PatientPackageStatus" NOT NULL DEFAULT 'ACTIVE',
    "paymentStatus" "PackagePaymentStatus" NOT NULL DEFAULT 'UNPAID',
    "paidAt" TIMESTAMP(3),
    "paidConfirmedById" UUID,
    "soldById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_package_balances" (
    "id" UUID NOT NULL,
    "patientPackageId" UUID NOT NULL,
    "creditType" "CreditType" NOT NULL,
    "total" INTEGER NOT NULL,
    "used" INTEGER NOT NULL DEFAULT 0,
    "reserved" INTEGER NOT NULL DEFAULT 0,
    "categoryId" UUID,
    "serviceIds" UUID[],

    CONSTRAINT "patient_package_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "package_ledger" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "balanceId" UUID NOT NULL,
    "appointmentItemId" UUID,
    "type" "PackageLedgerType" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "note" TEXT,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "package_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offers" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "type" "OfferType" NOT NULL,
    "value" DECIMAL(10,2),
    "buyQty" INTEGER,
    "getQty" INTEGER,
    "rewardValidityDays" INTEGER,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "allBranches" BOOLEAN NOT NULL DEFAULT true,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offer_branches" (
    "offerId" UUID NOT NULL,
    "branchId" UUID NOT NULL,

    CONSTRAINT "offer_branches_pkey" PRIMARY KEY ("offerId","branchId")
);

-- CreateTable
CREATE TABLE "offer_targets" (
    "id" UUID NOT NULL,
    "offerId" UUID NOT NULL,
    "serviceId" UUID,
    "packageId" UUID,
    "categoryId" UUID,

    CONSTRAINT "offer_targets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_items" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "appointmentId" UUID NOT NULL,
    "serviceId" UUID NOT NULL,
    "serviceName" TEXT NOT NULL,
    "doctorId" UUID,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "basePrice" DECIMAL(10,2),
    "offerId" UUID,
    "discount" DECIMAL(10,2),
    "unitPrice" DECIMAL(10,2),
    "total" DECIMAL(10,2),
    "durationMin" INTEGER NOT NULL,
    "patientPackageId" UUID,
    "balanceId" UUID,
    "finalQuantity" INTEGER,
    "finalTotal" DECIMAL(10,2),
    "uncoveredQuantity" INTEGER,
    "isPreCheck" BOOLEAN NOT NULL DEFAULT false,
    "preCheckStatus" "PreCheckStatus",
    "preCheckNote" TEXT,
    "preCheckDecidedAt" TIMESTAMP(3),
    "preCheckDecidedById" UUID,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointment_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_attachments" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "appointmentId" UUID NOT NULL,
    "uploadedById" UUID NOT NULL,
    "storagePath" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversations" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "userId" UUID,
    "whatsappPhone" TEXT,
    "whatsappUserId" TEXT,
    "whatsappName" TEXT,
    "whatsappNameSaved" BOOLEAN NOT NULL DEFAULT false,
    "channel" "Channel" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "assignedToId" UUID,
    "assignedById" UUID,
    "assignedAt" TIMESTAMP(3),
    "kind" "ConversationKind" NOT NULL DEFAULT 'CUSTOMER',
    "routedBranchId" UUID,
    "routedAt" TIMESTAMP(3),
    "contextClearedAt" TIMESTAMP(3),

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversation_summaries" (
    "id" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "whatsappConfigId" UUID,
    "fromMessageId" UUID NOT NULL,
    "toMessageId" UUID NOT NULL,
    "fromAt" TIMESTAMP(3) NOT NULL,
    "toAt" TIMESTAMP(3) NOT NULL,
    "messageCount" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversation_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversation_memories" (
    "id" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "whatsappConfigId" UUID,
    "profile" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversation_memories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_sessions" (
    "id" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "aiEnabled" BOOLEAN NOT NULL DEFAULT true,
    "aiToggledById" UUID,
    "aiToggledAt" TIMESTAMP(3),

    CONSTRAINT "chat_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "escalations" (
    "id" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "messageId" UUID,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolvedById" UUID,

    CONSTRAINT "escalations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "sessionId" UUID,
    "senderType" "SenderType" NOT NULL,
    "senderId" UUID,
    "content" TEXT NOT NULL,
    "metadata" JSONB,
    "whatsappMessageId" TEXT,
    "whatsappConfigId" UUID,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "deliveryStatus" "MessageDelivery" NOT NULL DEFAULT 'SENT',
    "sendAttempts" INTEGER NOT NULL DEFAULT 0,
    "aiAgentId" UUID,
    "replyToId" UUID,
    "branchId" UUID,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversation_processing" (
    "conversationId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "status" "ConversationProcessingStatus" NOT NULL DEFAULT 'IDLE',
    "lastInboundAt" TIMESTAMP(3) NOT NULL,
    "readyAt" TIMESTAMP(3) NOT NULL,
    "lastInboundWasVoice" BOOLEAN NOT NULL DEFAULT false,
    "claimedAt" TIMESTAMP(3),
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "nextRetryAt" TIMESTAMP(3),
    "lastError" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversation_processing_pkey" PRIMARY KEY ("conversationId")
);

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

-- CreateTable
CREATE TABLE "clinic_ai_credits" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "aiEnabled" BOOLEAN NOT NULL DEFAULT true,
    "voiceReplyEnabled" BOOLEAN NOT NULL DEFAULT false,
    "imageAnalysisEnabled" BOOLEAN NOT NULL DEFAULT false,
    "imageAutoReplyEnabled" BOOLEAN NOT NULL DEFAULT true,
    "unitBalance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "replyUnitPrice" DECIMAL(6,2) NOT NULL DEFAULT 1,
    "staffReplyUnitPrice" DECIMAL(6,2) NOT NULL DEFAULT 1,
    "campaignUnitPrice" DECIMAL(6,2) NOT NULL DEFAULT 1,
    "lowUnitsThreshold" INTEGER NOT NULL DEFAULT 50,
    "lowUnitsNotifiedAt" TIMESTAMP(3),
    "unitsOutNotifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_ai_credits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_usage_logs" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "sessionId" UUID,
    "messageId" UUID,
    "kind" "AiUsageKind" NOT NULL DEFAULT 'REPLY',
    "model" TEXT NOT NULL,
    "promptTokens" INTEGER,
    "completionTokens" INTEGER,
    "totalTokens" INTEGER,
    "cachedInputTokens" INTEGER,
    "cacheWriteTokens" INTEGER,
    "audioSeconds" INTEGER,
    "inputRatePerM" DECIMAL(12,4) NOT NULL,
    "cachedInputRatePerM" DECIMAL(12,4),
    "cacheWriteRatePerM" DECIMAL(12,4),
    "outputRatePerM" DECIMAL(12,4) NOT NULL,
    "rawCost" DECIMAL(18,8) NOT NULL,
    "unitsCharged" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "aiAgentId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_usage_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_unit_ledger" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "type" "AiUnitLedgerType" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "balanceAfter" DECIMAL(12,2) NOT NULL,
    "usageId" UUID,
    "note" TEXT,
    "actorId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_unit_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_appointment_templates" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "purpose" "AppointmentTemplatePurpose" NOT NULL,
    "templateName" TEXT NOT NULL,
    "languageCode" TEXT NOT NULL,
    "variableMap" TEXT[],
    "bodyText" TEXT NOT NULL DEFAULT '',
    "headerText" TEXT NOT NULL DEFAULT '',
    "footerText" TEXT NOT NULL DEFAULT '',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "leadMinutes" INTEGER NOT NULL DEFAULT 1440,
    "delayMinutes" INTEGER NOT NULL DEFAULT 120,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_appointment_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_profile_sections" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "health_profile_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_profile_questions" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "sectionId" UUID NOT NULL,
    "parentId" UUID,
    "showWhen" BOOLEAN,
    "label" TEXT NOT NULL,
    "helpText" TEXT,
    "type" "HealthQuestionType" NOT NULL,
    "audience" "HealthQuestionAudience" NOT NULL DEFAULT 'PATIENT',
    "required" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "minValue" DOUBLE PRECISION,
    "maxValue" DOUBLE PRECISION,
    "unit" TEXT,
    "multiline" BOOLEAN NOT NULL DEFAULT false,
    "placeholder" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "health_profile_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_question_options" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "health_question_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_health_profiles" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_health_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_health_answers" (
    "id" UUID NOT NULL,
    "profileId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "optionId" UUID,
    "value" JSONB,
    "questionSnapshot" JSONB NOT NULL,
    "source" "HealthAnswerSource" NOT NULL,
    "updatedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_health_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_health_answer_revisions" (
    "id" UUID NOT NULL,
    "answerId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "oldValue" JSONB,
    "newValue" JSONB,
    "source" "HealthAnswerSource" NOT NULL,
    "editedById" UUID NOT NULL,
    "editedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "patient_health_answer_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_records" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "doctorId" UUID NOT NULL,
    "branchId" UUID,
    "appointmentId" UUID,
    "visitDate" DATE NOT NULL,
    "chiefComplaint" TEXT,
    "diagnosis" TEXT,
    "clinicalNotes" TEXT,
    "followUpDate" DATE,
    "followUpReminderSentAt" TIMESTAMP(3),
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "treatment_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_procedures" (
    "id" UUID NOT NULL,
    "recordId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "kind" "ProcedureKind" NOT NULL DEFAULT 'OTHER',
    "name" TEXT NOT NULL,
    "note" TEXT,
    "cost" DECIMAL(10,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "treatment_procedures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescriptions" (
    "id" UUID NOT NULL,
    "recordId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "drugName" TEXT NOT NULL,
    "dose" TEXT,
    "frequency" TEXT,
    "durationDays" INTEGER,
    "instructions" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_record_revisions" (
    "id" UUID NOT NULL,
    "recordId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "editedById" UUID NOT NULL,
    "editedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "snapshot" JSONB NOT NULL,

    CONSTRAINT "treatment_record_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_feedback" (
    "id" UUID NOT NULL,
    "appointmentId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "rating" INTEGER,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversation_pins" (
    "userId" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversation_pins_pkey" PRIMARY KEY ("userId","conversationId")
);

-- CreateTable
CREATE TABLE "inbox_labels" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inbox_labels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversation_labels" (
    "labelId" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversation_labels_pkey" PRIMARY KEY ("labelId","conversationId")
);

-- CreateTable
CREATE TABLE "conversation_reminders" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "createdById" UUID NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "visibility" "NoteVisibility" NOT NULL DEFAULT 'PRIVATE',
    "doneAt" TIMESTAMP(3),
    "doneById" UUID,
    "whatsappNotifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversation_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal_notes" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "authorId" UUID,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "internal_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "message_notes" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "messageId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "visibility" "NoteVisibility" NOT NULL DEFAULT 'PRIVATE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quick_replies" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "category" TEXT,
    "mediaPath" TEXT,
    "mediaMimeType" TEXT,
    "mediaWidth" INTEGER,
    "mediaHeight" INTEGER,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quick_replies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_alerts" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "messageId" UUID,
    "recipientId" UUID NOT NULL,
    "actorId" UUID,
    "kind" "StaffAlertKind" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolvedById" UUID,

    CONSTRAINT "staff_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_assistant_settings" (
    "clinicId" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "batchMinutes" INTEGER NOT NULL DEFAULT 5,
    "alertTemplateName" TEXT,
    "alertTemplateLanguage" TEXT,
    "alertVariableMap" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "alertBodyText" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "staff_assistant_settings_pkey" PRIMARY KEY ("clinicId")
);

-- CreateTable
CREATE TABLE "member_whatsapp_links" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "phone" TEXT,
    "whatsappUserId" TEXT,
    "whatsappConfigId" UUID,
    "verifiedAt" TIMESTAMP(3),
    "linkCode" TEXT,
    "linkCodeExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "member_whatsapp_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_event_recipients" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "event" "StaffEvent" NOT NULL,
    "memberId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "staff_event_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_notifications" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "event" "StaffEvent" NOT NULL,
    "text" TEXT NOT NULL,
    "conversationId" UUID,
    "appointmentId" UUID,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),
    "detailsPending" BOOLEAN NOT NULL DEFAULT false,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,

    CONSTRAINT "staff_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_pending_actions" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "tool" TEXT NOT NULL,
    "args" JSONB NOT NULL,
    "summary" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),

    CONSTRAINT "staff_pending_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_report_settings" (
    "clinicId" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "sendMinute" INTEGER NOT NULL DEFAULT 1320,
    "coverage" "DataReportCoverage" NOT NULL DEFAULT 'TODAY',
    "lastRunOn" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "data_report_settings_pkey" PRIMARY KEY ("clinicId")
);

-- CreateTable
CREATE TABLE "data_report_deliveries" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "filters" JSONB NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "announcedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,

    CONSTRAINT "data_report_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operations" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "serviceId" UUID,
    "name" TEXT NOT NULL,
    "status" "OperationStatus" NOT NULL DEFAULT 'REQUESTED',
    "source" "OperationSource" NOT NULL DEFAULT 'STAFF',
    "doctorId" UUID,
    "branchId" UUID,
    "hospitalName" TEXT,
    "scheduledDate" DATE,
    "startTime" TEXT,
    "durationMin" INTEGER,
    "blockSchedule" BOOLEAN NOT NULL DEFAULT true,
    "anesthesia" TEXT,
    "price" DECIMAL(10,2),
    "consentSigned" BOOLEAN NOT NULL DEFAULT false,
    "preOpInstructions" TEXT,
    "postOpInstructions" TEXT,
    "requestNote" TEXT,
    "notes" TEXT,
    "coordinatorId" UUID,
    "conversationId" UUID,
    "cancelReason" TEXT,
    "doneAt" TIMESTAMP(3),
    "reminderSentAt" TIMESTAMP(3),
    "followUpSentAt" TIMESTAMP(3),
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "operations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operation_checklist_items" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "operationId" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "doneAt" TIMESTAMP(3),
    "doneById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operation_checklist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operation_payments" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "operationId" UUID NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "method" TEXT,
    "note" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operation_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operation_events" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "operationId" UUID NOT NULL,
    "actorId" UUID,
    "type" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operation_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operation_attachments" (
    "id" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
    "operationId" UUID NOT NULL,
    "uploadedById" UUID NOT NULL,
    "storagePath" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operation_attachments_pkey" PRIMARY KEY ("id")
);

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
    "address" TEXT NOT NULL,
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
    "address" TEXT NOT NULL,
    "source" "MarketingOptOutSource" NOT NULL,
    "campaignId" UUID,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "marketing_opt_outs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clinics_slug_key" ON "clinics"("slug");

-- CreateIndex
CREATE INDEX "knowledge_docs_clinicId_idx" ON "knowledge_docs"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "knowledge_docs_clinicId_slug_key" ON "knowledge_docs"("clinicId", "slug");

-- CreateIndex
CREATE INDEX "branches_clinicId_idx" ON "branches"("clinicId");

-- CreateIndex
CREATE INDEX "branch_phones_branchId_idx" ON "branch_phones"("branchId");

-- CreateIndex
CREATE INDEX "branch_phones_clinicId_idx" ON "branch_phones"("clinicId");

-- CreateIndex
CREATE INDEX "branch_hours_clinicId_idx" ON "branch_hours"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "branch_hours_branchId_dayOfWeek_key" ON "branch_hours"("branchId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "clinic_phones_clinicId_idx" ON "clinic_phones"("clinicId");

-- CreateIndex
CREATE INDEX "clinic_socials_clinicId_idx" ON "clinic_socials"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_configs_phoneNumberId_key" ON "whatsapp_configs"("phoneNumberId");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_configs_evolutionInstanceName_key" ON "whatsapp_configs"("evolutionInstanceName");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_configs_webhookToken_key" ON "whatsapp_configs"("webhookToken");

-- CreateIndex
CREATE INDEX "whatsapp_configs_clinicId_idx" ON "whatsapp_configs"("clinicId");

-- CreateIndex
CREATE INDEX "whatsapp_configs_branchId_idx" ON "whatsapp_configs"("branchId");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_history_syncs_whatsappConfigId_key" ON "whatsapp_history_syncs"("whatsappConfigId");

-- CreateIndex
CREATE INDEX "whatsapp_history_syncs_clinicId_idx" ON "whatsapp_history_syncs"("clinicId");

-- CreateIndex
CREATE INDEX "clinic_members_clinicId_idx" ON "clinic_members"("clinicId");

-- CreateIndex
CREATE INDEX "clinic_members_clinicRoleId_idx" ON "clinic_members"("clinicRoleId");

-- CreateIndex
CREATE INDEX "clinic_members_homeBranchId_idx" ON "clinic_members"("homeBranchId");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_members_userId_clinicId_key" ON "clinic_members"("userId", "clinicId");

-- CreateIndex
CREATE INDEX "clinic_member_branches_branchId_idx" ON "clinic_member_branches"("branchId");

-- CreateIndex
CREATE INDEX "ai_agents_clinicId_idx" ON "ai_agents"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "ai_agents_clinicId_name_key" ON "ai_agents"("clinicId", "name");

-- CreateIndex
CREATE INDEX "ai_agent_numbers_whatsappConfigId_idx" ON "ai_agent_numbers"("whatsappConfigId");

-- CreateIndex
CREATE INDEX "ai_agent_numbers_clinicId_idx" ON "ai_agent_numbers"("clinicId");

-- CreateIndex
CREATE INDEX "ai_agent_branches_branchId_idx" ON "ai_agent_branches"("branchId");

-- CreateIndex
CREATE INDEX "ai_agent_branches_clinicId_idx" ON "ai_agent_branches"("clinicId");

-- CreateIndex
CREATE INDEX "ai_agent_hours_clinicId_idx" ON "ai_agent_hours"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "ai_agent_hours_agentId_dayOfWeek_key" ON "ai_agent_hours"("agentId", "dayOfWeek");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_roles_clinicId_name_key" ON "clinic_roles"("clinicId", "name");

-- CreateIndex
CREATE INDEX "clinic_requests_status_idx" ON "clinic_requests"("status");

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

-- CreateIndex
CREATE UNIQUE INDEX "doctors_profileId_key" ON "doctors"("profileId");

-- CreateIndex
CREATE INDEX "doctors_clinicId_idx" ON "doctors"("clinicId");

-- CreateIndex
CREATE INDEX "doctors_specialtyId_idx" ON "doctors"("specialtyId");

-- CreateIndex
CREATE INDEX "specialties_clinicId_idx" ON "specialties"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "specialties_clinicId_name_key" ON "specialties"("clinicId", "name");

-- CreateIndex
CREATE INDEX "doctor_branches_branchId_idx" ON "doctor_branches"("branchId");

-- CreateIndex
CREATE INDEX "doctor_branches_clinicId_idx" ON "doctor_branches"("clinicId");

-- CreateIndex
CREATE INDEX "availability_rules_doctorId_idx" ON "availability_rules"("doctorId");

-- CreateIndex
CREATE INDEX "availability_rules_branchId_idx" ON "availability_rules"("branchId");

-- CreateIndex
CREATE INDEX "availability_rules_clinicId_idx" ON "availability_rules"("clinicId");

-- CreateIndex
CREATE INDEX "doctor_day_queues_clinicId_idx" ON "doctor_day_queues"("clinicId");

-- CreateIndex
CREATE INDEX "doctor_day_queues_branchId_idx" ON "doctor_day_queues"("branchId");

-- CreateIndex
CREATE UNIQUE INDEX "doctor_day_queues_doctorId_branchId_date_key" ON "doctor_day_queues"("doctorId", "branchId", "date");

-- CreateIndex
CREATE INDEX "slots_doctorId_date_idx" ON "slots"("doctorId", "date");

-- CreateIndex
CREATE INDEX "slots_branchId_idx" ON "slots"("branchId");

-- CreateIndex
CREATE INDEX "slots_clinicId_date_idx" ON "slots"("clinicId", "date");

-- CreateIndex
CREATE INDEX "slots_heldById_idx" ON "slots"("heldById");

-- CreateIndex
CREATE INDEX "slots_blockedByOperationId_idx" ON "slots"("blockedByOperationId");

-- CreateIndex
CREATE INDEX "appointments_clinicId_idx" ON "appointments"("clinicId");

-- CreateIndex
CREATE INDEX "appointments_branchId_idx" ON "appointments"("branchId");

-- CreateIndex
CREATE INDEX "appointments_patientId_idx" ON "appointments"("patientId");

-- CreateIndex
CREATE INDEX "appointments_doctorId_idx" ON "appointments"("doctorId");

-- CreateIndex
CREATE INDEX "appointments_referredByDoctorId_idx" ON "appointments"("referredByDoctorId");

-- CreateIndex
CREATE INDEX "appointments_queueId_idx" ON "appointments"("queueId");

-- CreateIndex
CREATE INDEX "appointments_slotId_idx" ON "appointments"("slotId");

-- CreateIndex
CREATE INDEX "appointments_doctorId_bookingDate_idx" ON "appointments"("doctorId", "bookingDate");

-- CreateIndex
CREATE INDEX "appointments_status_reminderSentAt_idx" ON "appointments"("status", "reminderSentAt");

-- CreateIndex
CREATE INDEX "appointments_status_feedbackRequestedAt_idx" ON "appointments"("status", "feedbackRequestedAt");

-- CreateIndex
CREATE INDEX "appointments_status_completedAt_idx" ON "appointments"("status", "completedAt");

-- CreateIndex
CREATE INDEX "appointments_campaignRecipientId_idx" ON "appointments"("campaignRecipientId");

-- CreateIndex
CREATE INDEX "catalog_categories_clinicId_idx" ON "catalog_categories"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_categories_clinicId_name_key" ON "catalog_categories"("clinicId", "name");

-- CreateIndex
CREATE INDEX "services_clinicId_idx" ON "services"("clinicId");

-- CreateIndex
CREATE INDEX "services_categoryId_idx" ON "services"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "services_clinicId_name_key" ON "services"("clinicId", "name");

-- CreateIndex
CREATE INDEX "service_branches_branchId_idx" ON "service_branches"("branchId");

-- CreateIndex
CREATE INDEX "service_price_tiers_serviceId_idx" ON "service_price_tiers"("serviceId");

-- CreateIndex
CREATE INDEX "doctor_services_serviceId_idx" ON "doctor_services"("serviceId");

-- CreateIndex
CREATE INDEX "rule_services_serviceId_idx" ON "rule_services"("serviceId");

-- CreateIndex
CREATE INDEX "packages_clinicId_idx" ON "packages"("clinicId");

-- CreateIndex
CREATE INDEX "packages_categoryId_idx" ON "packages"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "packages_clinicId_name_key" ON "packages"("clinicId", "name");

-- CreateIndex
CREATE INDEX "package_branches_branchId_idx" ON "package_branches"("branchId");

-- CreateIndex
CREATE INDEX "package_items_packageId_idx" ON "package_items"("packageId");

-- CreateIndex
CREATE INDEX "package_item_services_serviceId_idx" ON "package_item_services"("serviceId");

-- CreateIndex
CREATE INDEX "patient_packages_clinicId_patientId_idx" ON "patient_packages"("clinicId", "patientId");

-- CreateIndex
CREATE INDEX "patient_packages_branchId_idx" ON "patient_packages"("branchId");

-- CreateIndex
CREATE INDEX "patient_packages_status_expiresAt_idx" ON "patient_packages"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "patient_package_balances_patientPackageId_idx" ON "patient_package_balances"("patientPackageId");

-- CreateIndex
CREATE INDEX "package_ledger_balanceId_createdAt_idx" ON "package_ledger"("balanceId", "createdAt");

-- CreateIndex
CREATE INDEX "package_ledger_appointmentItemId_idx" ON "package_ledger"("appointmentItemId");

-- CreateIndex
CREATE INDEX "package_ledger_clinicId_idx" ON "package_ledger"("clinicId");

-- CreateIndex
CREATE INDEX "offers_clinicId_idx" ON "offers"("clinicId");

-- CreateIndex
CREATE INDEX "offer_branches_branchId_idx" ON "offer_branches"("branchId");

-- CreateIndex
CREATE INDEX "offer_targets_offerId_idx" ON "offer_targets"("offerId");

-- CreateIndex
CREATE INDEX "offer_targets_serviceId_idx" ON "offer_targets"("serviceId");

-- CreateIndex
CREATE INDEX "offer_targets_packageId_idx" ON "offer_targets"("packageId");

-- CreateIndex
CREATE INDEX "offer_targets_categoryId_idx" ON "offer_targets"("categoryId");

-- CreateIndex
CREATE INDEX "appointment_items_appointmentId_idx" ON "appointment_items"("appointmentId");

-- CreateIndex
CREATE INDEX "appointment_items_serviceId_idx" ON "appointment_items"("serviceId");

-- CreateIndex
CREATE INDEX "appointment_items_serviceId_preCheckStatus_idx" ON "appointment_items"("serviceId", "preCheckStatus");

-- CreateIndex
CREATE INDEX "appointment_items_patientPackageId_idx" ON "appointment_items"("patientPackageId");

-- CreateIndex
CREATE INDEX "appointment_items_clinicId_idx" ON "appointment_items"("clinicId");

-- CreateIndex
CREATE INDEX "appointment_attachments_clinicId_appointmentId_idx" ON "appointment_attachments"("clinicId", "appointmentId");

-- CreateIndex
CREATE INDEX "appointment_attachments_appointmentId_idx" ON "appointment_attachments"("appointmentId");

-- CreateIndex
CREATE INDEX "conversations_clinicId_idx" ON "conversations"("clinicId");

-- CreateIndex
CREATE INDEX "conversations_clinicId_kind_idx" ON "conversations"("clinicId", "kind");

-- CreateIndex
CREATE INDEX "conversations_assignedToId_idx" ON "conversations"("assignedToId");

-- CreateIndex
CREATE INDEX "conversations_assignedById_idx" ON "conversations"("assignedById");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_clinicId_whatsappPhone_key" ON "conversations"("clinicId", "whatsappPhone");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_clinicId_whatsappUserId_key" ON "conversations"("clinicId", "whatsappUserId");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_clinicId_userId_channel_key" ON "conversations"("clinicId", "userId", "channel");

-- CreateIndex
CREATE INDEX "conversation_summaries_conversationId_whatsappConfigId_toAt_idx" ON "conversation_summaries"("conversationId", "whatsappConfigId", "toAt");

-- CreateIndex
CREATE INDEX "conversation_summaries_clinicId_idx" ON "conversation_summaries"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "conversation_summaries_conversationId_toMessageId_key" ON "conversation_summaries"("conversationId", "toMessageId");

-- CreateIndex
CREATE INDEX "conversation_memories_clinicId_idx" ON "conversation_memories"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "conversation_memories_conversationId_whatsappConfigId_key" ON "conversation_memories"("conversationId", "whatsappConfigId");

-- CreateIndex
CREATE INDEX "chat_sessions_conversationId_idx" ON "chat_sessions"("conversationId");

-- CreateIndex
CREATE INDEX "chat_sessions_clinicId_idx" ON "chat_sessions"("clinicId");

-- CreateIndex
CREATE INDEX "escalations_conversationId_idx" ON "escalations"("conversationId");

-- CreateIndex
CREATE INDEX "escalations_sessionId_idx" ON "escalations"("sessionId");

-- CreateIndex
CREATE INDEX "escalations_clinicId_idx" ON "escalations"("clinicId");

-- CreateIndex
CREATE INDEX "escalations_messageId_idx" ON "escalations"("messageId");

-- CreateIndex
CREATE INDEX "messages_conversationId_idx" ON "messages"("conversationId");

-- CreateIndex
CREATE INDEX "messages_conversationId_createdAt_idx" ON "messages"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "messages_sessionId_idx" ON "messages"("sessionId");

-- CreateIndex
CREATE INDEX "messages_clinicId_createdAt_idx" ON "messages"("clinicId", "createdAt");

-- CreateIndex
CREATE INDEX "messages_conversationId_whatsappMessageId_idx" ON "messages"("conversationId", "whatsappMessageId");

-- CreateIndex
CREATE INDEX "messages_clinicId_whatsappMessageId_idx" ON "messages"("clinicId", "whatsappMessageId");

-- CreateIndex
CREATE INDEX "messages_conversationId_whatsappConfigId_createdAt_idx" ON "messages"("conversationId", "whatsappConfigId", "createdAt");

-- CreateIndex
CREATE INDEX "messages_conversationId_branchId_idx" ON "messages"("conversationId", "branchId");

-- CreateIndex
CREATE INDEX "messages_replyToId_idx" ON "messages"("replyToId");

-- CreateIndex
CREATE INDEX "messages_sessionId_processedAt_idx" ON "messages"("sessionId", "processedAt");

-- CreateIndex
CREATE INDEX "messages_sessionId_deliveryStatus_idx" ON "messages"("sessionId", "deliveryStatus");

-- CreateIndex
CREATE INDEX "conversation_processing_status_readyAt_idx" ON "conversation_processing"("status", "readyAt");

-- CreateIndex
CREATE INDEX "conversation_processing_status_nextRetryAt_idx" ON "conversation_processing"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "conversation_processing_clinicId_idx" ON "conversation_processing"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_ai_credits_clinicId_key" ON "clinic_ai_credits"("clinicId");

-- CreateIndex
CREATE INDEX "ai_usage_logs_clinicId_createdAt_idx" ON "ai_usage_logs"("clinicId", "createdAt");

-- CreateIndex
CREATE INDEX "ai_usage_logs_aiAgentId_createdAt_idx" ON "ai_usage_logs"("aiAgentId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ai_usage_logs_messageId_kind_key" ON "ai_usage_logs"("messageId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "ai_unit_ledger_usageId_key" ON "ai_unit_ledger"("usageId");

-- CreateIndex
CREATE INDEX "ai_unit_ledger_clinicId_createdAt_idx" ON "ai_unit_ledger"("clinicId", "createdAt");

-- CreateIndex
CREATE INDEX "clinic_appointment_templates_clinicId_idx" ON "clinic_appointment_templates"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_appointment_templates_clinicId_purpose_key" ON "clinic_appointment_templates"("clinicId", "purpose");

-- CreateIndex
CREATE INDEX "health_profile_sections_clinicId_sortOrder_idx" ON "health_profile_sections"("clinicId", "sortOrder");

-- CreateIndex
CREATE INDEX "health_profile_questions_sectionId_sortOrder_idx" ON "health_profile_questions"("sectionId", "sortOrder");

-- CreateIndex
CREATE INDEX "health_profile_questions_clinicId_idx" ON "health_profile_questions"("clinicId");

-- CreateIndex
CREATE INDEX "health_profile_questions_parentId_idx" ON "health_profile_questions"("parentId");

-- CreateIndex
CREATE INDEX "health_question_options_questionId_sortOrder_idx" ON "health_question_options"("questionId", "sortOrder");

-- CreateIndex
CREATE INDEX "health_question_options_clinicId_idx" ON "health_question_options"("clinicId");

-- CreateIndex
CREATE INDEX "patient_health_profiles_patientId_idx" ON "patient_health_profiles"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "patient_health_profiles_clinicId_patientId_key" ON "patient_health_profiles"("clinicId", "patientId");

-- CreateIndex
CREATE INDEX "patient_health_answers_questionId_idx" ON "patient_health_answers"("questionId");

-- CreateIndex
CREATE INDEX "patient_health_answers_optionId_idx" ON "patient_health_answers"("optionId");

-- CreateIndex
CREATE INDEX "patient_health_answers_clinicId_idx" ON "patient_health_answers"("clinicId");

-- CreateIndex
CREATE INDEX "patient_health_answers_updatedById_idx" ON "patient_health_answers"("updatedById");

-- CreateIndex
CREATE UNIQUE INDEX "patient_health_answers_profileId_questionId_key" ON "patient_health_answers"("profileId", "questionId");

-- CreateIndex
CREATE INDEX "patient_health_answer_revisions_answerId_editedAt_idx" ON "patient_health_answer_revisions"("answerId", "editedAt");

-- CreateIndex
CREATE INDEX "patient_health_answer_revisions_clinicId_idx" ON "patient_health_answer_revisions"("clinicId");

-- CreateIndex
CREATE INDEX "patient_health_answer_revisions_editedById_idx" ON "patient_health_answer_revisions"("editedById");

-- CreateIndex
CREATE UNIQUE INDEX "treatment_records_appointmentId_key" ON "treatment_records"("appointmentId");

-- CreateIndex
CREATE INDEX "treatment_records_clinicId_patientId_visitDate_idx" ON "treatment_records"("clinicId", "patientId", "visitDate");

-- CreateIndex
CREATE INDEX "treatment_records_clinicId_doctorId_idx" ON "treatment_records"("clinicId", "doctorId");

-- CreateIndex
CREATE INDEX "treatment_records_branchId_idx" ON "treatment_records"("branchId");

-- CreateIndex
CREATE INDEX "treatment_records_followUpReminderSentAt_followUpDate_idx" ON "treatment_records"("followUpReminderSentAt", "followUpDate");

-- CreateIndex
CREATE INDEX "treatment_procedures_recordId_idx" ON "treatment_procedures"("recordId");

-- CreateIndex
CREATE INDEX "treatment_procedures_clinicId_idx" ON "treatment_procedures"("clinicId");

-- CreateIndex
CREATE INDEX "prescriptions_recordId_idx" ON "prescriptions"("recordId");

-- CreateIndex
CREATE INDEX "prescriptions_clinicId_idx" ON "prescriptions"("clinicId");

-- CreateIndex
CREATE INDEX "treatment_record_revisions_recordId_editedAt_idx" ON "treatment_record_revisions"("recordId", "editedAt");

-- CreateIndex
CREATE INDEX "treatment_record_revisions_clinicId_idx" ON "treatment_record_revisions"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_feedback_appointmentId_key" ON "appointment_feedback"("appointmentId");

-- CreateIndex
CREATE INDEX "appointment_feedback_clinicId_idx" ON "appointment_feedback"("clinicId");

-- CreateIndex
CREATE INDEX "appointment_feedback_patientId_idx" ON "appointment_feedback"("patientId");

-- CreateIndex
CREATE INDEX "conversation_pins_conversationId_idx" ON "conversation_pins"("conversationId");

-- CreateIndex
CREATE INDEX "conversation_pins_clinicId_userId_idx" ON "conversation_pins"("clinicId", "userId");

-- CreateIndex
CREATE INDEX "inbox_labels_ownerId_idx" ON "inbox_labels"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "inbox_labels_clinicId_ownerId_name_key" ON "inbox_labels"("clinicId", "ownerId", "name");

-- CreateIndex
CREATE INDEX "conversation_labels_conversationId_idx" ON "conversation_labels"("conversationId");

-- CreateIndex
CREATE INDEX "conversation_reminders_conversationId_idx" ON "conversation_reminders"("conversationId");

-- CreateIndex
CREATE INDEX "conversation_reminders_clinicId_doneAt_dueAt_idx" ON "conversation_reminders"("clinicId", "doneAt", "dueAt");

-- CreateIndex
CREATE INDEX "conversation_reminders_createdById_doneAt_idx" ON "conversation_reminders"("createdById", "doneAt");

-- CreateIndex
CREATE INDEX "conversation_reminders_doneById_idx" ON "conversation_reminders"("doneById");

-- CreateIndex
CREATE INDEX "internal_notes_conversationId_createdAt_idx" ON "internal_notes"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "internal_notes_clinicId_idx" ON "internal_notes"("clinicId");

-- CreateIndex
CREATE INDEX "internal_notes_authorId_idx" ON "internal_notes"("authorId");

-- CreateIndex
CREATE INDEX "message_notes_conversationId_idx" ON "message_notes"("conversationId");

-- CreateIndex
CREATE INDEX "message_notes_messageId_idx" ON "message_notes"("messageId");

-- CreateIndex
CREATE INDEX "message_notes_clinicId_idx" ON "message_notes"("clinicId");

-- CreateIndex
CREATE INDEX "message_notes_authorId_idx" ON "message_notes"("authorId");

-- CreateIndex
CREATE INDEX "quick_replies_clinicId_idx" ON "quick_replies"("clinicId");

-- CreateIndex
CREATE INDEX "quick_replies_createdById_idx" ON "quick_replies"("createdById");

-- CreateIndex
CREATE INDEX "staff_alerts_recipientId_resolvedAt_idx" ON "staff_alerts"("recipientId", "resolvedAt");

-- CreateIndex
CREATE INDEX "staff_alerts_conversationId_idx" ON "staff_alerts"("conversationId");

-- CreateIndex
CREATE INDEX "staff_alerts_messageId_idx" ON "staff_alerts"("messageId");

-- CreateIndex
CREATE INDEX "staff_alerts_clinicId_idx" ON "staff_alerts"("clinicId");

-- CreateIndex
CREATE INDEX "staff_alerts_actorId_idx" ON "staff_alerts"("actorId");

-- CreateIndex
CREATE INDEX "staff_alerts_resolvedById_idx" ON "staff_alerts"("resolvedById");

-- CreateIndex
CREATE UNIQUE INDEX "member_whatsapp_links_memberId_key" ON "member_whatsapp_links"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "member_whatsapp_links_linkCode_key" ON "member_whatsapp_links"("linkCode");

-- CreateIndex
CREATE INDEX "member_whatsapp_links_whatsappConfigId_idx" ON "member_whatsapp_links"("whatsappConfigId");

-- CreateIndex
CREATE UNIQUE INDEX "member_whatsapp_links_clinicId_phone_key" ON "member_whatsapp_links"("clinicId", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "member_whatsapp_links_clinicId_whatsappUserId_key" ON "member_whatsapp_links"("clinicId", "whatsappUserId");

-- CreateIndex
CREATE INDEX "staff_event_recipients_clinicId_event_idx" ON "staff_event_recipients"("clinicId", "event");

-- CreateIndex
CREATE INDEX "staff_event_recipients_memberId_idx" ON "staff_event_recipients"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "staff_event_recipients_event_memberId_key" ON "staff_event_recipients"("event", "memberId");

-- CreateIndex
CREATE INDEX "staff_notifications_sentAt_createdAt_idx" ON "staff_notifications"("sentAt", "createdAt");

-- CreateIndex
CREATE INDEX "staff_notifications_memberId_detailsPending_idx" ON "staff_notifications"("memberId", "detailsPending");

-- CreateIndex
CREATE INDEX "staff_notifications_clinicId_idx" ON "staff_notifications"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "staff_notifications_memberId_dedupeKey_key" ON "staff_notifications"("memberId", "dedupeKey");

-- CreateIndex
CREATE INDEX "staff_pending_actions_conversationId_consumedAt_idx" ON "staff_pending_actions"("conversationId", "consumedAt");

-- CreateIndex
CREATE INDEX "staff_pending_actions_clinicId_idx" ON "staff_pending_actions"("clinicId");

-- CreateIndex
CREATE INDEX "staff_pending_actions_actorId_idx" ON "staff_pending_actions"("actorId");

-- CreateIndex
CREATE INDEX "data_report_deliveries_sentAt_createdAt_idx" ON "data_report_deliveries"("sentAt", "createdAt");

-- CreateIndex
CREATE INDEX "data_report_deliveries_clinicId_idx" ON "data_report_deliveries"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "data_report_deliveries_memberId_dedupeKey_key" ON "data_report_deliveries"("memberId", "dedupeKey");

-- CreateIndex
CREATE INDEX "operations_clinicId_status_idx" ON "operations"("clinicId", "status");

-- CreateIndex
CREATE INDEX "operations_clinicId_scheduledDate_idx" ON "operations"("clinicId", "scheduledDate");

-- CreateIndex
CREATE INDEX "operations_patientId_idx" ON "operations"("patientId");

-- CreateIndex
CREATE INDEX "operations_doctorId_scheduledDate_idx" ON "operations"("doctorId", "scheduledDate");

-- CreateIndex
CREATE INDEX "operations_branchId_idx" ON "operations"("branchId");

-- CreateIndex
CREATE INDEX "operations_serviceId_idx" ON "operations"("serviceId");

-- CreateIndex
CREATE INDEX "operations_coordinatorId_idx" ON "operations"("coordinatorId");

-- CreateIndex
CREATE INDEX "operations_status_reminderSentAt_idx" ON "operations"("status", "reminderSentAt");

-- CreateIndex
CREATE INDEX "operations_status_followUpSentAt_idx" ON "operations"("status", "followUpSentAt");

-- CreateIndex
CREATE INDEX "operation_checklist_items_operationId_idx" ON "operation_checklist_items"("operationId");

-- CreateIndex
CREATE INDEX "operation_checklist_items_clinicId_idx" ON "operation_checklist_items"("clinicId");

-- CreateIndex
CREATE INDEX "operation_payments_operationId_idx" ON "operation_payments"("operationId");

-- CreateIndex
CREATE INDEX "operation_payments_clinicId_idx" ON "operation_payments"("clinicId");

-- CreateIndex
CREATE INDEX "operation_events_operationId_createdAt_idx" ON "operation_events"("operationId", "createdAt");

-- CreateIndex
CREATE INDEX "operation_events_clinicId_idx" ON "operation_events"("clinicId");

-- CreateIndex
CREATE INDEX "operation_events_actorId_idx" ON "operation_events"("actorId");

-- CreateIndex
CREATE INDEX "operation_attachments_operationId_idx" ON "operation_attachments"("operationId");

-- CreateIndex
CREATE INDEX "operation_attachments_clinicId_idx" ON "operation_attachments"("clinicId");

-- CreateIndex
CREATE INDEX "operation_attachments_uploadedById_idx" ON "operation_attachments"("uploadedById");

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
CREATE INDEX "campaign_recipients_clinicId_address_sentAt_idx" ON "campaign_recipients"("clinicId", "address", "sentAt");

-- CreateIndex
CREATE INDEX "campaign_recipients_clinicId_status_idx" ON "campaign_recipients"("clinicId", "status");

-- CreateIndex
CREATE INDEX "campaign_recipients_profileId_idx" ON "campaign_recipients"("profileId");

-- CreateIndex
CREATE INDEX "campaign_recipients_conversationId_idx" ON "campaign_recipients"("conversationId");

-- CreateIndex
CREATE UNIQUE INDEX "campaign_recipients_campaignId_address_key" ON "campaign_recipients"("campaignId", "address");

-- CreateIndex
CREATE INDEX "marketing_opt_outs_campaignId_idx" ON "marketing_opt_outs"("campaignId");

-- CreateIndex
CREATE UNIQUE INDEX "marketing_opt_outs_clinicId_address_key" ON "marketing_opt_outs"("clinicId", "address");

-- AddForeignKey
ALTER TABLE "knowledge_docs" ADD CONSTRAINT "knowledge_docs_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_phones" ADD CONSTRAINT "branch_phones_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_phones" ADD CONSTRAINT "branch_phones_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_hours" ADD CONSTRAINT "branch_hours_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_hours" ADD CONSTRAINT "branch_hours_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_phones" ADD CONSTRAINT "clinic_phones_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_socials" ADD CONSTRAINT "clinic_socials_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_configs" ADD CONSTRAINT "whatsapp_configs_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_configs" ADD CONSTRAINT "whatsapp_configs_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_history_syncs" ADD CONSTRAINT "whatsapp_history_syncs_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_history_syncs" ADD CONSTRAINT "whatsapp_history_syncs_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_members" ADD CONSTRAINT "clinic_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_members" ADD CONSTRAINT "clinic_members_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_members" ADD CONSTRAINT "clinic_members_clinicRoleId_fkey" FOREIGN KEY ("clinicRoleId") REFERENCES "clinic_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_members" ADD CONSTRAINT "clinic_members_homeBranchId_fkey" FOREIGN KEY ("homeBranchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_member_branches" ADD CONSTRAINT "clinic_member_branches_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "clinic_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_member_branches" ADD CONSTRAINT "clinic_member_branches_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agents" ADD CONSTRAINT "ai_agents_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_numbers" ADD CONSTRAINT "ai_agent_numbers_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "ai_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_numbers" ADD CONSTRAINT "ai_agent_numbers_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_numbers" ADD CONSTRAINT "ai_agent_numbers_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_branches" ADD CONSTRAINT "ai_agent_branches_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "ai_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_branches" ADD CONSTRAINT "ai_agent_branches_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_branches" ADD CONSTRAINT "ai_agent_branches_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_hours" ADD CONSTRAINT "ai_agent_hours_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_hours" ADD CONSTRAINT "ai_agent_hours_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "ai_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_roles" ADD CONSTRAINT "clinic_roles_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_requests" ADD CONSTRAINT "clinic_requests_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_requests" ADD CONSTRAINT "clinic_requests_createdClinicId_fkey" FOREIGN KEY ("createdClinicId") REFERENCES "clinics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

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

-- AddForeignKey
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_specialtyId_fkey" FOREIGN KEY ("specialtyId") REFERENCES "specialties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "specialties" ADD CONSTRAINT "specialties_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_branches" ADD CONSTRAINT "doctor_branches_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_branches" ADD CONSTRAINT "doctor_branches_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_branches" ADD CONSTRAINT "doctor_branches_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_rules" ADD CONSTRAINT "availability_rules_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_rules" ADD CONSTRAINT "availability_rules_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_rules" ADD CONSTRAINT "availability_rules_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_day_queues" ADD CONSTRAINT "doctor_day_queues_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_day_queues" ADD CONSTRAINT "doctor_day_queues_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_day_queues" ADD CONSTRAINT "doctor_day_queues_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_day_queues" ADD CONSTRAINT "doctor_day_queues_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "availability_rules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slots" ADD CONSTRAINT "slots_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slots" ADD CONSTRAINT "slots_heldById_fkey" FOREIGN KEY ("heldById") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slots" ADD CONSTRAINT "slots_blockedByOperationId_fkey" FOREIGN KEY ("blockedByOperationId") REFERENCES "operations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slots" ADD CONSTRAINT "slots_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slots" ADD CONSTRAINT "slots_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slots" ADD CONSTRAINT "slots_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "availability_rules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_campaignRecipientId_fkey" FOREIGN KEY ("campaignRecipientId") REFERENCES "campaign_recipients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_referredByDoctorId_fkey" FOREIGN KEY ("referredByDoctorId") REFERENCES "doctors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "availability_rules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_queueId_fkey" FOREIGN KEY ("queueId") REFERENCES "doctor_day_queues"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_categories" ADD CONSTRAINT "catalog_categories_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "catalog_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_preCheckServiceId_fkey" FOREIGN KEY ("preCheckServiceId") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_branches" ADD CONSTRAINT "service_branches_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_branches" ADD CONSTRAINT "service_branches_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_price_tiers" ADD CONSTRAINT "service_price_tiers_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_services" ADD CONSTRAINT "doctor_services_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_services" ADD CONSTRAINT "doctor_services_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rule_services" ADD CONSTRAINT "rule_services_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "availability_rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rule_services" ADD CONSTRAINT "rule_services_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "packages" ADD CONSTRAINT "packages_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "packages" ADD CONSTRAINT "packages_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "catalog_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_branches" ADD CONSTRAINT "package_branches_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_branches" ADD CONSTRAINT "package_branches_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_items" ADD CONSTRAINT "package_items_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_items" ADD CONSTRAINT "package_items_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "catalog_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_item_services" ADD CONSTRAINT "package_item_services_packageItemId_fkey" FOREIGN KEY ("packageItemId") REFERENCES "package_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_item_services" ADD CONSTRAINT "package_item_services_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_packages" ADD CONSTRAINT "patient_packages_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_packages" ADD CONSTRAINT "patient_packages_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_packages" ADD CONSTRAINT "patient_packages_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "packages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_packages" ADD CONSTRAINT "patient_packages_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_packages" ADD CONSTRAINT "patient_packages_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_package_balances" ADD CONSTRAINT "patient_package_balances_patientPackageId_fkey" FOREIGN KEY ("patientPackageId") REFERENCES "patient_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_ledger" ADD CONSTRAINT "package_ledger_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_ledger" ADD CONSTRAINT "package_ledger_balanceId_fkey" FOREIGN KEY ("balanceId") REFERENCES "patient_package_balances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_ledger" ADD CONSTRAINT "package_ledger_appointmentItemId_fkey" FOREIGN KEY ("appointmentItemId") REFERENCES "appointment_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_branches" ADD CONSTRAINT "offer_branches_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_branches" ADD CONSTRAINT "offer_branches_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_targets" ADD CONSTRAINT "offer_targets_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_targets" ADD CONSTRAINT "offer_targets_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_targets" ADD CONSTRAINT "offer_targets_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_targets" ADD CONSTRAINT "offer_targets_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "catalog_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_items" ADD CONSTRAINT "appointment_items_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_items" ADD CONSTRAINT "appointment_items_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_items" ADD CONSTRAINT "appointment_items_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_items" ADD CONSTRAINT "appointment_items_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_items" ADD CONSTRAINT "appointment_items_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_items" ADD CONSTRAINT "appointment_items_patientPackageId_fkey" FOREIGN KEY ("patientPackageId") REFERENCES "patient_packages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_items" ADD CONSTRAINT "appointment_items_balanceId_fkey" FOREIGN KEY ("balanceId") REFERENCES "patient_package_balances"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_attachments" ADD CONSTRAINT "appointment_attachments_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_attachments" ADD CONSTRAINT "appointment_attachments_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_attachments" ADD CONSTRAINT "appointment_attachments_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_routedBranchId_fkey" FOREIGN KEY ("routedBranchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_summaries" ADD CONSTRAINT "conversation_summaries_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_summaries" ADD CONSTRAINT "conversation_summaries_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_summaries" ADD CONSTRAINT "conversation_summaries_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_memories" ADD CONSTRAINT "conversation_memories_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_memories" ADD CONSTRAINT "conversation_memories_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_memories" ADD CONSTRAINT "conversation_memories_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_sessions" ADD CONSTRAINT "chat_sessions_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_sessions" ADD CONSTRAINT "chat_sessions_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_sessions" ADD CONSTRAINT "chat_sessions_aiToggledById_fkey" FOREIGN KEY ("aiToggledById") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escalations" ADD CONSTRAINT "escalations_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escalations" ADD CONSTRAINT "escalations_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escalations" ADD CONSTRAINT "escalations_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "chat_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escalations" ADD CONSTRAINT "escalations_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escalations" ADD CONSTRAINT "escalations_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_aiAgentId_fkey" FOREIGN KEY ("aiAgentId") REFERENCES "ai_agents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "chat_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_processing" ADD CONSTRAINT "conversation_processing_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_processing" ADD CONSTRAINT "conversation_processing_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_ai_profiles" ADD CONSTRAINT "clinic_ai_profiles_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_ai_credits" ADD CONSTRAINT "clinic_ai_credits_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_usage_logs" ADD CONSTRAINT "ai_usage_logs_aiAgentId_fkey" FOREIGN KEY ("aiAgentId") REFERENCES "ai_agents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_usage_logs" ADD CONSTRAINT "ai_usage_logs_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_usage_logs" ADD CONSTRAINT "ai_usage_logs_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "chat_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_usage_logs" ADD CONSTRAINT "ai_usage_logs_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_unit_ledger" ADD CONSTRAINT "ai_unit_ledger_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_unit_ledger" ADD CONSTRAINT "ai_unit_ledger_usageId_fkey" FOREIGN KEY ("usageId") REFERENCES "ai_usage_logs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_appointment_templates" ADD CONSTRAINT "clinic_appointment_templates_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_profile_sections" ADD CONSTRAINT "health_profile_sections_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_profile_questions" ADD CONSTRAINT "health_profile_questions_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_profile_questions" ADD CONSTRAINT "health_profile_questions_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "health_profile_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_profile_questions" ADD CONSTRAINT "health_profile_questions_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "health_profile_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_question_options" ADD CONSTRAINT "health_question_options_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_question_options" ADD CONSTRAINT "health_question_options_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "health_profile_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_health_profiles" ADD CONSTRAINT "patient_health_profiles_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_health_profiles" ADD CONSTRAINT "patient_health_profiles_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_health_answers" ADD CONSTRAINT "patient_health_answers_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_health_answers" ADD CONSTRAINT "patient_health_answers_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "patient_health_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_health_answers" ADD CONSTRAINT "patient_health_answers_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "health_profile_questions"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_health_answers" ADD CONSTRAINT "patient_health_answers_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "health_question_options"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_health_answers" ADD CONSTRAINT "patient_health_answers_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "profiles"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_health_answer_revisions" ADD CONSTRAINT "patient_health_answer_revisions_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_health_answer_revisions" ADD CONSTRAINT "patient_health_answer_revisions_answerId_fkey" FOREIGN KEY ("answerId") REFERENCES "patient_health_answers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_health_answer_revisions" ADD CONSTRAINT "patient_health_answer_revisions_editedById_fkey" FOREIGN KEY ("editedById") REFERENCES "profiles"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_records" ADD CONSTRAINT "treatment_records_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_records" ADD CONSTRAINT "treatment_records_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_records" ADD CONSTRAINT "treatment_records_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_records" ADD CONSTRAINT "treatment_records_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_records" ADD CONSTRAINT "treatment_records_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_records" ADD CONSTRAINT "treatment_records_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_procedures" ADD CONSTRAINT "treatment_procedures_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_procedures" ADD CONSTRAINT "treatment_procedures_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "treatment_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "treatment_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_record_revisions" ADD CONSTRAINT "treatment_record_revisions_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_record_revisions" ADD CONSTRAINT "treatment_record_revisions_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "treatment_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_record_revisions" ADD CONSTRAINT "treatment_record_revisions_editedById_fkey" FOREIGN KEY ("editedById") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_feedback" ADD CONSTRAINT "appointment_feedback_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_feedback" ADD CONSTRAINT "appointment_feedback_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_feedback" ADD CONSTRAINT "appointment_feedback_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_pins" ADD CONSTRAINT "conversation_pins_userId_fkey" FOREIGN KEY ("userId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_pins" ADD CONSTRAINT "conversation_pins_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_pins" ADD CONSTRAINT "conversation_pins_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inbox_labels" ADD CONSTRAINT "inbox_labels_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inbox_labels" ADD CONSTRAINT "inbox_labels_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_labels" ADD CONSTRAINT "conversation_labels_labelId_fkey" FOREIGN KEY ("labelId") REFERENCES "inbox_labels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_labels" ADD CONSTRAINT "conversation_labels_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_reminders" ADD CONSTRAINT "conversation_reminders_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_reminders" ADD CONSTRAINT "conversation_reminders_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_reminders" ADD CONSTRAINT "conversation_reminders_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_reminders" ADD CONSTRAINT "conversation_reminders_doneById_fkey" FOREIGN KEY ("doneById") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal_notes" ADD CONSTRAINT "internal_notes_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal_notes" ADD CONSTRAINT "internal_notes_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal_notes" ADD CONSTRAINT "internal_notes_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_notes" ADD CONSTRAINT "message_notes_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_notes" ADD CONSTRAINT "message_notes_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_notes" ADD CONSTRAINT "message_notes_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_notes" ADD CONSTRAINT "message_notes_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quick_replies" ADD CONSTRAINT "quick_replies_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quick_replies" ADD CONSTRAINT "quick_replies_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_alerts" ADD CONSTRAINT "staff_alerts_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_alerts" ADD CONSTRAINT "staff_alerts_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_alerts" ADD CONSTRAINT "staff_alerts_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_alerts" ADD CONSTRAINT "staff_alerts_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_alerts" ADD CONSTRAINT "staff_alerts_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_alerts" ADD CONSTRAINT "staff_alerts_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_assistant_settings" ADD CONSTRAINT "staff_assistant_settings_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member_whatsapp_links" ADD CONSTRAINT "member_whatsapp_links_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member_whatsapp_links" ADD CONSTRAINT "member_whatsapp_links_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "clinic_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member_whatsapp_links" ADD CONSTRAINT "member_whatsapp_links_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_event_recipients" ADD CONSTRAINT "staff_event_recipients_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_event_recipients" ADD CONSTRAINT "staff_event_recipients_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "clinic_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_notifications" ADD CONSTRAINT "staff_notifications_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_notifications" ADD CONSTRAINT "staff_notifications_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "clinic_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_pending_actions" ADD CONSTRAINT "staff_pending_actions_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_pending_actions" ADD CONSTRAINT "staff_pending_actions_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_pending_actions" ADD CONSTRAINT "staff_pending_actions_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_report_settings" ADD CONSTRAINT "data_report_settings_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_report_deliveries" ADD CONSTRAINT "data_report_deliveries_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_report_deliveries" ADD CONSTRAINT "data_report_deliveries_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "clinic_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operations" ADD CONSTRAINT "operations_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operations" ADD CONSTRAINT "operations_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operations" ADD CONSTRAINT "operations_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operations" ADD CONSTRAINT "operations_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operations" ADD CONSTRAINT "operations_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operations" ADD CONSTRAINT "operations_coordinatorId_fkey" FOREIGN KEY ("coordinatorId") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_checklist_items" ADD CONSTRAINT "operation_checklist_items_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_checklist_items" ADD CONSTRAINT "operation_checklist_items_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "operations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_payments" ADD CONSTRAINT "operation_payments_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_payments" ADD CONSTRAINT "operation_payments_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "operations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_events" ADD CONSTRAINT "operation_events_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_events" ADD CONSTRAINT "operation_events_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "operations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_events" ADD CONSTRAINT "operation_events_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_attachments" ADD CONSTRAINT "operation_attachments_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_attachments" ADD CONSTRAINT "operation_attachments_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "operations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_attachments" ADD CONSTRAINT "operation_attachments_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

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


-- ─── What schema.prisma can't describe ───────────────────────────────────────

-- At most one of optionId (SELECT) / value (TEXT, NUMBER, BOOLEAN); both null = a
-- cleared answer (row kept so its edit history survives).
ALTER TABLE "patient_health_answers" ADD CONSTRAINT "patient_health_answers_one_value_chk"
  CHECK ("optionId" IS NULL OR "value" IS NULL);

-- One primary and one official (Meta) WhatsApp number per clinic.
CREATE UNIQUE INDEX "whatsapp_configs_one_primary_per_clinic"
  ON "whatsapp_configs" ("clinicId") WHERE "isPrimary";
CREATE UNIQUE INDEX "whatsapp_configs_one_official_per_clinic"
  ON "whatsapp_configs" ("clinicId") WHERE "provider" = 'META_CLOUD';

-- Live inbox without Supabase Realtime: the five inbox tables announce their
-- changes with NOTIFY, and the NestJS API (apps/api/src/core/realtime) LISTENs, loads
-- the row, checks who may see it, and streams it to browsers.
--
-- The payload carries ids only: any role that can connect may LISTEN, and NOTIFY
-- is capped at 8000 bytes. Notifications go out on commit, so the row is there
-- when the API reads it, and a rolled-back write announces nothing.

CREATE FUNCTION public.notify_inbox_change()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  r record;
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; ELSE r := NEW; END IF;
  PERFORM pg_notify('inbox_changes', json_build_object(
    'table', TG_TABLE_NAME,
    'op', lower(TG_OP),
    'id', r.id,
    'clinicId', r."clinicId",
    'conversationId', r."conversationId"
  )::text);
  RETURN NULL;
END $$;

-- Messages: new ones, and edits the open thread shows (a transcript or voice
-- note attached later, a reaction). Not read receipts or delivery bookkeeping,
-- which change constantly and which no screen listens for.
CREATE TRIGGER inbox_change_insert AFTER INSERT ON "messages"
  FOR EACH ROW EXECUTE FUNCTION public.notify_inbox_change();
CREATE TRIGGER inbox_change_update AFTER UPDATE OF "content", "metadata" ON "messages"
  FOR EACH ROW
  WHEN (OLD."content" IS DISTINCT FROM NEW."content" OR OLD."metadata" IS DISTINCT FROM NEW."metadata")
  EXECUTE FUNCTION public.notify_inbox_change();

-- Escalations and colleague alerts: raised, then resolved.
CREATE TRIGGER inbox_change_insert AFTER INSERT ON "escalations"
  FOR EACH ROW EXECUTE FUNCTION public.notify_inbox_change();
CREATE TRIGGER inbox_change_update AFTER UPDATE OF "resolvedAt" ON "escalations"
  FOR EACH ROW WHEN (OLD."resolvedAt" IS DISTINCT FROM NEW."resolvedAt")
  EXECUTE FUNCTION public.notify_inbox_change();

CREATE TRIGGER inbox_change_insert AFTER INSERT ON "staff_alerts"
  FOR EACH ROW EXECUTE FUNCTION public.notify_inbox_change();
CREATE TRIGGER inbox_change_update AFTER UPDATE OF "resolvedAt" ON "staff_alerts"
  FOR EACH ROW WHEN (OLD."resolvedAt" IS DISTINCT FROM NEW."resolvedAt")
  EXECUTE FUNCTION public.notify_inbox_change();

-- Notes: added or deleted, never edited.
CREATE TRIGGER inbox_change AFTER INSERT OR DELETE ON "internal_notes"
  FOR EACH ROW EXECUTE FUNCTION public.notify_inbox_change();
CREATE TRIGGER inbox_change AFTER INSERT OR DELETE ON "message_notes"
  FOR EACH ROW EXECUTE FUNCTION public.notify_inbox_change();
