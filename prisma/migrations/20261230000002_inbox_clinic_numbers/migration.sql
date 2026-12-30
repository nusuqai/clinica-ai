-- Branch-limited staff also see the clinic-level WhatsApp numbers (no branch),
-- except messages branch routing tagged with another branch. Mirrors
-- lib/inbox-scope.ts; the app checks that itself, this is what the browser's live
-- updates go through. Functions only, no data or table changes. Idempotent.
-- Only on Supabase (see 20261115000001).
DO $outer$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'auth' AND p.proname = 'uid'
  ) THEN
    RAISE NOTICE 'auth.uid() not found — skipping inbox RLS (not a Supabase database)';
    RETURN;
  END IF;

  -- A message on a clinic-level number, with no branch, and the signed-in user
  -- works in at least one branch of the clinic?
  EXECUTE $fn$
    CREATE OR REPLACE FUNCTION public.inbox_clinic_number_is_mine(p_clinic uuid, p_config uuid, p_branch uuid)
    RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $body$
      SELECT p_config IS NOT NULL AND p_branch IS NULL
        AND EXISTS (
          SELECT 1 FROM whatsapp_configs w
          WHERE w.id = p_config AND w."clinicId" = p_clinic AND w."branchId" IS NULL
        )
        AND EXISTS (
          SELECT 1
          FROM clinic_member_branches mb
          JOIN clinic_members m ON m.id = mb."memberId"
          WHERE m."userId" = auth.uid() AND m."clinicId" = p_clinic
        )
    $body$
  $fn$;

  EXECUTE $fn$
    CREATE OR REPLACE FUNCTION public.can_read_message(p_clinic uuid, p_conversation uuid, p_config uuid, p_branch uuid)
    RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $body$
      SELECT CASE public.inbox_access(p_clinic)
               WHEN 'all' THEN true
               WHEN 'branches' THEN public.inbox_number_in_my_branches(p_clinic, p_config)
                                 OR public.inbox_branch_is_mine(p_clinic, p_branch)
                                 OR public.inbox_clinic_number_is_mine(p_clinic, p_config, p_branch)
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
                        OR public.inbox_branch_is_mine(p_clinic, x."branchId")
                        OR public.inbox_clinic_number_is_mine(p_clinic, x."whatsappConfigId", x."branchId"))
               )
               ELSE false
             END
    $body$
  $fn$;

  EXECUTE 'REVOKE ALL ON FUNCTION public.inbox_clinic_number_is_mine(uuid, uuid, uuid) FROM PUBLIC, anon';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.inbox_clinic_number_is_mine(uuid, uuid, uuid) TO authenticated';
END $outer$;
