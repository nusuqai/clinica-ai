-- The phone's chat-history upload after linking a WhatsApp Web number.
ALTER TABLE "whatsapp_configs"
  ADD COLUMN "historyLinkedAt" TIMESTAMP(3),
  ADD COLUMN "historyReceived" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "historyGrewAt" TIMESTAMP(3),
  ADD COLUMN "historyUploadedAt" TIMESTAMP(3);

-- Numbers linked before this: their upload is long finished.
UPDATE "whatsapp_configs"
SET "historyLinkedAt" = "createdAt", "historyGrewAt" = "createdAt", "historyUploadedAt" = now()
WHERE "provider" = 'EVOLUTION';
