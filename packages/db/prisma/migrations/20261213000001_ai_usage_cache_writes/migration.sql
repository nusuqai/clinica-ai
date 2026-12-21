-- gpt-6 bills prompt-cache WRITES separately (1.25x the input rate), reported
-- as usage.input_tokens_details.cache_write_tokens. Record the count and the
-- snapshotted rate per usage row so cost stays exact and reproducible.
-- Additive + nullable: existing rows keep NULL (billed at the plain input rate).
ALTER TABLE "ai_usage_logs" ADD COLUMN "cacheWriteTokens" INTEGER;
ALTER TABLE "ai_usage_logs" ADD COLUMN "cacheWriteRatePerM" DECIMAL(12,4);
