-- #29 agent conversation memory: summary segments, long-term profile, MEMORY usage kind.

-- AlterEnum
ALTER TYPE "AiUsageKind" ADD VALUE 'MEMORY';

-- AlterTable
ALTER TABLE "conversations" ADD COLUMN "memoryProfile" TEXT,
ADD COLUMN "memoryProfileUpdatedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "conversation_summaries" (
    "id" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "clinicId" UUID NOT NULL,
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

-- CreateIndex
CREATE UNIQUE INDEX "conversation_summaries_conversationId_toMessageId_key" ON "conversation_summaries"("conversationId", "toMessageId");
CREATE INDEX "conversation_summaries_conversationId_toAt_idx" ON "conversation_summaries"("conversationId", "toAt");
CREATE INDEX "conversation_summaries_clinicId_idx" ON "conversation_summaries"("clinicId");
CREATE INDEX "messages_conversationId_createdAt_idx" ON "messages"("conversationId", "createdAt");

-- AddForeignKey
ALTER TABLE "conversation_summaries" ADD CONSTRAINT "conversation_summaries_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "conversation_summaries" ADD CONSTRAINT "conversation_summaries_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Server-only table: Prisma (table owner) reads it; browsers never do.
ALTER TABLE public.conversation_summaries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.conversation_summaries FROM anon, authenticated;
