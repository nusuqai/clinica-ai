-- PER_UNIT services: the fewest units a patient can book (null = no minimum).
ALTER TABLE "services" ADD COLUMN "minQuantity" INTEGER;
