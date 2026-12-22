-- A clinic's logo, tab icon and link-preview picture now belong to its website
-- (theme.brand, in the draft and in every published version), and its colours
-- come from the website's palette. The website row keeps its published logo
-- for the dashboard and lists, which do not read the version.

-- AlterTable
ALTER TABLE "websites" ADD COLUMN "logoUrl" TEXT;

-- theme.brand gets the clinic's logo and dark mode's logo; dark mode keeps only on/off.
UPDATE "websites" w
SET "draft" = jsonb_set(
  w."draft" #- '{theme,darkMode,logoUrl}',
  '{theme,brand}',
  jsonb_build_object(
    'logo', c."logoUrl",
    'logoDark', COALESCE(w."draft" -> 'theme' -> 'darkMode' -> 'logoUrl', 'null'::jsonb),
    'icon', NULL,
    'shareImage', NULL
  )
)
FROM "clinics" c
WHERE c."id" = w."clinicId";

UPDATE "website_versions" v
SET "content" = jsonb_set(
  v."content" #- '{theme,darkMode,logoUrl}',
  '{theme,brand}',
  jsonb_build_object(
    'logo', c."logoUrl",
    'logoDark', COALESCE(v."content" -> 'theme' -> 'darkMode' -> 'logoUrl', 'null'::jsonb),
    'icon', NULL,
    'shareImage', NULL
  )
)
FROM "websites" w
JOIN "clinics" c ON c."id" = w."clinicId"
WHERE w."id" = v."websiteId";

UPDATE "websites" w
SET "logoUrl" = v."content" -> 'theme' -> 'brand' ->> 'logo'
FROM "website_versions" v
WHERE v."id" = w."publishedId";

-- AlterTable
ALTER TABLE "clinics" DROP COLUMN "logoUrl",
DROP COLUMN "primaryColor",
DROP COLUMN "accentColor";
