-- Development tool: the AI ignores messages before this moment.
ALTER TABLE "conversations" ADD COLUMN "contextClearedAt" TIMESTAMP(3);
