-- A branch can have several photos for the clinic website, in order (the first
-- is the cover). The single photo it had is kept as the first.

-- AlterTable
ALTER TABLE "branches" ADD COLUMN "imageUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

UPDATE "branches" SET "imageUrls" = ARRAY["imageUrl"] WHERE "imageUrl" IS NOT NULL;

ALTER TABLE "branches" DROP COLUMN "imageUrl";
