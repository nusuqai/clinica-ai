import "#server-only";
import { Role } from "@prisma/client";
import { prisma } from "./prisma";
import type { ClinicContext, ClinicSummary, CurrentUser } from "./access";
import { PERMISSIONS, permissionsFor } from "./permissions";

export * from "./access";

// Finds the caller and their role in the database. The types, and the checks that need no
// database, are in access.ts.

const clinicSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  logoUrl: true,
  primaryColor: true,
  accentColor: true,
  kind: true,
} as const;

/** What CurrentUser needs from a Profile. */
export const currentUserSelect = {
  id: true,
  fullName: true,
  phone: true,
  isPlatformAdmin: true,
} as const;

/** The user with this id, or null. Trusts the id: see resolveSession for a login. */
export async function loadCurrentUser(id: string, email: string): Promise<CurrentUser | null> {
  const profile = await prisma.profile.findUnique({
    where: { id },
    select: currentUserSelect,
  });
  return profile ? { id, email, profile } : null;
}

/** The active clinic with this subdomain slug, or null. */
export async function findActiveClinic(slug: string): Promise<ClinicSummary | null> {
  return prisma.clinic.findFirst({ where: { slug, isActive: true }, select: clinicSelect });
}

/** `user`'s role and permissions in `clinic`, or null when they have no access. */
export async function resolveClinicContext(
  user: CurrentUser,
  clinic: ClinicSummary
): Promise<ClinicContext | null> {
  const membership = await prisma.clinicMember.findUnique({
    where: { userId_clinicId: { userId: user.id, clinicId: clinic.id } },
    select: {
      role: true,
      allBranches: true,
      branches: { select: { branchId: true } },
      clinicRole: { select: { name: true, permissions: true } },
    },
  });
  if (membership) {
    return {
      user,
      clinic,
      role: membership.role,
      permissions: permissionsFor(membership.role, membership.clinicRole?.permissions),
      roleName: membership.role === Role.STAFF ? (membership.clinicRole?.name ?? null) : null,
      branchIds:
        membership.role === Role.STAFF && !membership.allBranches
          ? membership.branches.map((b) => b.branchId)
          : null,
      viaPlatformAdmin: false,
    };
  }

  // A platform admin is a member of no clinic but may act as ADMIN inside any
  // one of them. Granting that here — rather than only in requireClinicMember —
  // is what makes it hold everywhere: every page, layout and server action
  // resolves access through this function, so otherwise a platform admin clears
  // a clinic's layout and is then bounced to /login by everything inside it.
  //
  // No host check needed: the clinic comes from the subdomain, so anywhere off a
  // clinic host getHostClinic() already returned null and we never reached here.
  if (user.profile.isPlatformAdmin) {
    return {
      user,
      clinic,
      role: Role.ADMIN,
      permissions: [...PERMISSIONS],
      roleName: null,
      branchIds: null,
      viaPlatformAdmin: true,
    };
  }

  return null;
}
