import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { connectionOptions } from "./database-url";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function connect() {
  const adapter = new PrismaPg({
    ...connectionOptions(process.env.DATABASE_URL),
    max: 10,
    // Without it, a request would wait forever for a busy or unreachable database.
    connectionTimeoutMillis: 10_000,
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? connect();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
