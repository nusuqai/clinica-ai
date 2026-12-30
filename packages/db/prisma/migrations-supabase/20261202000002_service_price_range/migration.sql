-- AFTER_CONSULTATION services: an optional expected price range (null = none).
ALTER TABLE "services" ADD COLUMN "priceMin" DECIMAL(10,2);
ALTER TABLE "services" ADD COLUMN "priceMax" DECIMAL(10,2);
