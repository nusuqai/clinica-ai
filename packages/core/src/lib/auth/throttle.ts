import "#server-only";
import { prisma } from "../prisma";

/**
 * Counts one attempt against `key` and returns 0, or the seconds to wait once
 * more than `limit` were made within the window. Kept in the database, so every
 * server shares the same counters.
 */
export async function throttle(key: string, limit: number, windowSeconds: number): Promise<number> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowSeconds * 1000);
  const [row] = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO auth_throttles AS t ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN t."resetAt" <= ${now} THEN 1 ELSE t."count" + 1 END,
      "resetAt" = CASE WHEN t."resetAt" <= ${now} THEN ${resetAt} ELSE t."resetAt" END
    RETURNING "count", "resetAt"
  `;
  return row.count > limit ? secondsUntil(row.resetAt, now) : 0;
}

/** Seconds until `key` starts over, without counting an attempt. */
export async function throttleRemaining(key: string): Promise<number> {
  const row = await prisma.authThrottle.findUnique({ where: { key } });
  const now = new Date();
  return row && row.resetAt > now ? secondsUntil(row.resetAt, now) : 0;
}

export async function clearThrottle(key: string): Promise<void> {
  await prisma.authThrottle.deleteMany({ where: { key } });
}

const secondsUntil = (at: Date, now: Date) =>
  Math.max(1, Math.ceil((at.getTime() - now.getTime()) / 1000));
