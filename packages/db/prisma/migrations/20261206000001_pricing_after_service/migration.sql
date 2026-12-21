-- AFTER_CONSULTATION → AFTER_SERVICE: the price is decided by the practitioner
-- when the service is done, with or without a pre-check visit. Existing rows
-- keep their value (Postgres renames the enum label in place).
ALTER TYPE "PricingType" RENAME VALUE 'AFTER_CONSULTATION' TO 'AFTER_SERVICE';
