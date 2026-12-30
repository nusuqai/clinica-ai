import { createRequire } from "node:module";
import { PrismaPg } from "@prisma/adapter-pg";

const { PrismaClient } = createRequire(import.meta.url)("@prisma/client");

/** A database client for the scripts here. Over TLS when the database is remote, like the
 *  app's own (packages/core/src/lib/database-url.ts). */
export function connect(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const url = new URL(connectionString);
  const plain =
    ["localhost", "127.0.0.1"].includes(url.hostname) || url.searchParams.has("sslmode");
  const ssl = plain ? undefined : { rejectUnauthorized: false };
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, ssl }) });
}
