-- The WhatsApp Web history sync now imports the name the clinic saved for each
-- contact in its own phone. This flag marks such a name so the contact's
-- profile name (pushName) on later messages doesn't overwrite it.
-- Additive with a default: existing rows keep today's behaviour.
ALTER TABLE "conversations" ADD COLUMN "whatsappNameSaved" BOOLEAN NOT NULL DEFAULT false;
