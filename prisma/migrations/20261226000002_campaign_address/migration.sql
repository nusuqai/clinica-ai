-- Campaign recipients and opt-outs are keyed by an address: the phone digits,
-- or the chat id when WhatsApp hides the number ("…@lid" / Meta BSUID).
ALTER TABLE "campaign_recipients" RENAME COLUMN "phone" TO "address";
ALTER INDEX "campaign_recipients_campaignId_phone_key" RENAME TO "campaign_recipients_campaignId_address_key";
ALTER INDEX "campaign_recipients_clinicId_phone_sentAt_idx" RENAME TO "campaign_recipients_clinicId_address_sentAt_idx";

ALTER TABLE "marketing_opt_outs" RENAME COLUMN "phone" TO "address";
ALTER INDEX "marketing_opt_outs_clinicId_phone_key" RENAME TO "marketing_opt_outs_clinicId_address_key";

ALTER TYPE "CampaignSkipReason" ADD VALUE 'HIDDEN_NUMBER';
