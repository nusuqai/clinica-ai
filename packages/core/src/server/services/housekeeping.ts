import "#server-only";
import { prisma } from "../../lib/prisma";
import { purgeExpiredAuth } from "./auth";

const DAY_MS = 24 * 60 * 60_000;

/** Deletes records nobody needs any more. Nothing depends on it running. */
export async function purgeOldRecords(now = new Date()): Promise<void> {
  const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS);
  await purgeExpiredAuth();
  // Undelivered alerts are kept.
  await prisma.staffNotification.deleteMany({ where: { sentAt: { lt: daysAgo(30) } } });
  await prisma.staffPendingAction.deleteMany({
    where: {
      OR: [{ consumedAt: { lt: daysAgo(7) } }, { consumedAt: null, expiresAt: { lt: daysAgo(7) } }],
    },
  });
  // Only the send records: the Excel files themselves are never stored.
  await prisma.dataReportDelivery.deleteMany({ where: { createdAt: { lt: daysAgo(30) } } });
}
