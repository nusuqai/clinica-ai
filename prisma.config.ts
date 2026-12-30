import { defineConfig } from "prisma/config";

// For the Prisma command line only; the app connects in packages/core/src/lib/prisma.ts.
// The npm scripts load the .env file. Migrations need a session connection, so not the
// pooled DATABASE_URL. `prisma generate` needs no database at all.
export default defineConfig({
  schema: "packages/db/prisma/schema.prisma",
  migrations: { path: "packages/db/prisma/migrations" },
  datasource: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "" },
});
