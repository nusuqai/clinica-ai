-- AI agents per WhatsApp number and per branch, with branch routing
-- (server/services/agentRouting.ts). Agent memory moves from one profile per
-- conversation to one per conversation + number.

-- ── Agents: scope, branch access, own instructions, links ────────────────────
CREATE TYPE "AiAgentScope" AS ENUM ('CLINIC', 'NUMBERS', 'RECEPTION', 'BRANCHES');
CREATE TYPE "AiAgentBranchAccess" AS ENUM ('OWN_BRANCH', 'ALL_BRANCHES');

ALTER TABLE "ai_agents"
  ADD COLUMN "scope" "AiAgentScope" NOT NULL DEFAULT 'CLINIC',
  ADD COLUMN "branchAccess" "AiAgentBranchAccess" NOT NULL DEFAULT 'OWN_BRANCH',
  ADD COLUMN "about" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "rules" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "restrictions" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "workflow" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "specialCases" TEXT NOT NULL DEFAULT '';

CREATE TABLE "ai_agent_numbers" (
  "agentId" UUID NOT NULL,
  "whatsappConfigId" UUID NOT NULL,
  "clinicId" UUID NOT NULL,
  CONSTRAINT "ai_agent_numbers_pkey" PRIMARY KEY ("agentId", "whatsappConfigId")
);
CREATE INDEX "ai_agent_numbers_whatsappConfigId_idx" ON "ai_agent_numbers"("whatsappConfigId");
CREATE INDEX "ai_agent_numbers_clinicId_idx" ON "ai_agent_numbers"("clinicId");
ALTER TABLE "ai_agent_numbers"
  ADD CONSTRAINT "ai_agent_numbers_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "ai_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "ai_agent_numbers_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "ai_agent_numbers_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ai_agent_branches" (
  "agentId" UUID NOT NULL,
  "branchId" UUID NOT NULL,
  "clinicId" UUID NOT NULL,
  CONSTRAINT "ai_agent_branches_pkey" PRIMARY KEY ("agentId", "branchId")
);
CREATE INDEX "ai_agent_branches_branchId_idx" ON "ai_agent_branches"("branchId");
CREATE INDEX "ai_agent_branches_clinicId_idx" ON "ai_agent_branches"("clinicId");
ALTER TABLE "ai_agent_branches"
  ADD CONSTRAINT "ai_agent_branches_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "ai_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "ai_agent_branches_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "ai_agent_branches_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ── Branch routing state ─────────────────────────────────────────────────────
ALTER TABLE "clinics" ADD COLUMN "branchRouting" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "conversations"
  ADD COLUMN "routedBranchId" UUID,
  ADD COLUMN "routedAt" TIMESTAMP(3);
ALTER TABLE "conversations"
  ADD CONSTRAINT "conversations_routedBranchId_fkey" FOREIGN KEY ("routedBranchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "messages" ADD COLUMN "branchId" UUID;
ALTER TABLE "messages"
  ADD CONSTRAINT "messages_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "messages_conversationId_branchId_idx" ON "messages"("conversationId", "branchId");

-- ── Memory per number ────────────────────────────────────────────────────────
ALTER TABLE "conversation_summaries" ADD COLUMN "whatsappConfigId" UUID;
-- A segment belongs to the number of the last message it covers.
UPDATE "conversation_summaries" s
   SET "whatsappConfigId" = m."whatsappConfigId"
  FROM "messages" m
 WHERE m."id" = s."toMessageId";
ALTER TABLE "conversation_summaries"
  ADD CONSTRAINT "conversation_summaries_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
DROP INDEX IF EXISTS "conversation_summaries_conversationId_toAt_idx";
CREATE INDEX "conversation_summaries_conversationId_whatsappConfigId_toAt_idx"
  ON "conversation_summaries"("conversationId", "whatsappConfigId", "toAt");

CREATE TABLE "conversation_memories" (
  "id" UUID NOT NULL,
  "conversationId" UUID NOT NULL,
  "clinicId" UUID NOT NULL,
  "whatsappConfigId" UUID,
  "profile" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "conversation_memories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "conversation_memories_conversationId_whatsappConfigId_key"
  ON "conversation_memories"("conversationId", "whatsappConfigId");
CREATE INDEX "conversation_memories_clinicId_idx" ON "conversation_memories"("clinicId");
ALTER TABLE "conversation_memories"
  ADD CONSTRAINT "conversation_memories_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "conversation_memories_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "conversation_memories_whatsappConfigId_fkey" FOREIGN KEY ("whatsappConfigId") REFERENCES "whatsapp_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The old single profile goes to the number of the newest summary segment.
INSERT INTO "conversation_memories" ("id", "conversationId", "clinicId", "whatsappConfigId", "profile", "updatedAt")
SELECT gen_random_uuid(), c."id", c."clinicId",
       (SELECT s."whatsappConfigId" FROM "conversation_summaries" s
         WHERE s."conversationId" = c."id" ORDER BY s."toAt" DESC LIMIT 1),
       c."memoryProfile", COALESCE(c."memoryProfileUpdatedAt", now())
  FROM "conversations" c
 WHERE c."memoryProfile" IS NOT NULL;

ALTER TABLE "conversations" DROP COLUMN "memoryProfile", DROP COLUMN "memoryProfileUpdatedAt";

-- ── Inbox RLS: a routed message is visible to its branch's staff ──────────────
-- Mirrors lib/inbox-scope.ts. Only on Supabase (see 20261115000001).
DO $outer$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'auth' AND p.proname = 'uid'
  ) THEN
    RAISE NOTICE 'auth.uid() not found — skipping inbox RLS (not a Supabase database)';
    RETURN;
  END IF;

  -- Is this branch one of the signed-in user's branches?
  EXECUTE $fn$
    CREATE OR REPLACE FUNCTION public.inbox_branch_is_mine(p_clinic uuid, p_branch uuid)
    RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $body$
      SELECT p_branch IS NOT NULL AND EXISTS (
        SELECT 1
        FROM clinic_member_branches mb
        JOIN clinic_members m ON m.id = mb."memberId"
        WHERE mb."branchId" = p_branch
          AND m."userId" = auth.uid() AND m."clinicId" = p_clinic
      )
    $body$
  $fn$;

  EXECUTE 'DROP POLICY IF EXISTS inbox_read ON public.messages';
  EXECUTE 'DROP POLICY IF EXISTS inbox_read ON public.conversations';
  EXECUTE 'DROP FUNCTION IF EXISTS public.can_read_message(uuid, uuid, uuid)';

  EXECUTE $fn$
    CREATE OR REPLACE FUNCTION public.can_read_message(p_clinic uuid, p_conversation uuid, p_config uuid, p_branch uuid)
    RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $body$
      SELECT CASE public.inbox_access(p_clinic)
               WHEN 'all' THEN true
               WHEN 'branches' THEN public.inbox_number_in_my_branches(p_clinic, p_config)
                                 OR public.inbox_branch_is_mine(p_clinic, p_branch)
               ELSE false
             END
          OR EXISTS (SELECT 1 FROM conversations c WHERE c.id = p_conversation AND c."userId" = auth.uid())
    $body$
  $fn$;

  EXECUTE $fn$
    CREATE OR REPLACE FUNCTION public.can_read_conversation(p_clinic uuid, p_conversation uuid, p_owner uuid)
    RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $body$
      SELECT COALESCE(p_owner = auth.uid(), false)
          OR CASE public.inbox_access(p_clinic)
               WHEN 'all' THEN true
               WHEN 'branches' THEN EXISTS (
                 SELECT 1 FROM messages x
                 WHERE x."conversationId" = p_conversation
                   AND (public.inbox_number_in_my_branches(p_clinic, x."whatsappConfigId")
                        OR public.inbox_branch_is_mine(p_clinic, x."branchId"))
               )
               ELSE false
             END
    $body$
  $fn$;

  EXECUTE 'REVOKE ALL ON FUNCTION public.inbox_branch_is_mine(uuid, uuid) FROM PUBLIC, anon';
  EXECUTE 'REVOKE ALL ON FUNCTION public.can_read_message(uuid, uuid, uuid, uuid) FROM PUBLIC, anon';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.inbox_branch_is_mine(uuid, uuid) TO authenticated';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.can_read_message(uuid, uuid, uuid, uuid) TO authenticated';

  EXECUTE 'CREATE POLICY inbox_read ON public.messages FOR SELECT TO authenticated
           USING (public.can_read_message("clinicId", "conversationId", "whatsappConfigId", "branchId"))';
  EXECUTE 'CREATE POLICY inbox_read ON public.conversations FOR SELECT TO authenticated
           USING (public.can_read_conversation("clinicId", id, "userId"))';
END $outer$;
