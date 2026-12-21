-- Live inbox without Supabase Realtime: the five inbox tables announce their
-- changes with NOTIFY, and the NestJS API (apps/api/src/realtime) LISTENs, loads
-- the row, checks who may see it, and streams it to browsers.
--
-- The payload carries ids only: any role that can connect may LISTEN, and NOTIFY
-- is capped at 8000 bytes. Notifications go out on commit, so the row is there
-- when the API reads it, and a rolled-back write announces nothing.
--
-- Plain Postgres; works the same on Supabase. Safe to run twice.

CREATE OR REPLACE FUNCTION public.notify_inbox_change()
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
DROP TRIGGER IF EXISTS inbox_change_insert ON "messages";
CREATE TRIGGER inbox_change_insert AFTER INSERT ON "messages"
  FOR EACH ROW EXECUTE FUNCTION public.notify_inbox_change();
DROP TRIGGER IF EXISTS inbox_change_update ON "messages";
CREATE TRIGGER inbox_change_update AFTER UPDATE OF "content", "metadata" ON "messages"
  FOR EACH ROW
  WHEN (OLD."content" IS DISTINCT FROM NEW."content" OR OLD."metadata" IS DISTINCT FROM NEW."metadata")
  EXECUTE FUNCTION public.notify_inbox_change();

-- Escalations and colleague alerts: raised, then resolved.
DROP TRIGGER IF EXISTS inbox_change_insert ON "escalations";
CREATE TRIGGER inbox_change_insert AFTER INSERT ON "escalations"
  FOR EACH ROW EXECUTE FUNCTION public.notify_inbox_change();
DROP TRIGGER IF EXISTS inbox_change_update ON "escalations";
CREATE TRIGGER inbox_change_update AFTER UPDATE OF "resolvedAt" ON "escalations"
  FOR EACH ROW WHEN (OLD."resolvedAt" IS DISTINCT FROM NEW."resolvedAt")
  EXECUTE FUNCTION public.notify_inbox_change();

DROP TRIGGER IF EXISTS inbox_change_insert ON "staff_alerts";
CREATE TRIGGER inbox_change_insert AFTER INSERT ON "staff_alerts"
  FOR EACH ROW EXECUTE FUNCTION public.notify_inbox_change();
DROP TRIGGER IF EXISTS inbox_change_update ON "staff_alerts";
CREATE TRIGGER inbox_change_update AFTER UPDATE OF "resolvedAt" ON "staff_alerts"
  FOR EACH ROW WHEN (OLD."resolvedAt" IS DISTINCT FROM NEW."resolvedAt")
  EXECUTE FUNCTION public.notify_inbox_change();

-- Notes: added or deleted, never edited.
DROP TRIGGER IF EXISTS inbox_change ON "internal_notes";
CREATE TRIGGER inbox_change AFTER INSERT OR DELETE ON "internal_notes"
  FOR EACH ROW EXECUTE FUNCTION public.notify_inbox_change();
DROP TRIGGER IF EXISTS inbox_change ON "message_notes";
CREATE TRIGGER inbox_change AFTER INSERT OR DELETE ON "message_notes"
  FOR EACH ROW EXECUTE FUNCTION public.notify_inbox_change();
