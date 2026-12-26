import "#server-only";
import { prisma } from "../../lib/prisma";
import type { BranchScope } from "../../lib/branch-scope";
import { branchesInScope, listBranches } from "../services/branches";

export async function clinicTimezone(clinicId: string): Promise<string> {
  const clinic = await prisma.clinic.findUnique({
    where: { id: clinicId },
    select: { timezone: true },
  });
  return clinic?.timezone ?? "Africa/Cairo";
}

/** The open branches a member covers, with their hours: what a schedule editor picks from. */
export async function branchesWithHours(clinicId: string, scope: BranchScope) {
  const rows = await listBranches(clinicId, { activeOnly: true });
  return branchesInScope(rows, scope).map((b) => ({
    id: b.id,
    name: b.name,
    hours: b.hours.map((h) => ({
      dayOfWeek: h.dayOfWeek,
      isClosed: h.isClosed,
      openTime: h.openTime,
      closeTime: h.closeTime,
    })),
  }));
}

/** Names behind the ids in a list: `{ id: name }`. */
export const namesById = (rows: { id: string; name: string }[]): Record<string, string> =>
  Object.fromEntries(rows.map((r) => [r.id, r.name]));
