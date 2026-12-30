import { defineConfig } from "prisma/config";

// For scripts/move-database.mjs only, on its temporary copy.
export default defineConfig({
  schema: "../schema.prisma",
  migrations: { path: "." },
  datasource: { url: process.env.MOVE_COPY_URL ?? "" },
});
