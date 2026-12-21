import "#server-only";
import { ClinicKind, Role } from "@prisma/client";
import { prisma } from "./prisma";
import { PERMISSIONS, PERMISSION_HOME, permissionsFor, type Permission } from "./permissions";

// Framework-free identity and tenancy rules, shared by the Next.js app
// (apps/web/lib/auth.ts) and the NestJS API (apps/api/src/auth). Each side only
// adds how it reads the session and host, and how it refuses a request.
//
// Identity lives on Profile; the per-clinic role lives on ClinicMember.

export type CurrentUser = {
  id: string;
  email: string;
  profile: {
    id: string;
    fullName: string;
    phone: string | null;
    isPlatformAdmin: boolean;
  };
};

export type ClinicSummary = {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  primaryColor: string | null;
  accentColor: string | null;
  /** CENTER or SOLO_DOCTOR — drives the landing page, agent and admin UI. */
  kind: ClinicKind;
};

export type ClinicContext = {
  user: CurrentUser;
  clinic: ClinicSummary;
  role: Role;
  /** What this user may manage here: everything for ADMIN, the assigned custom
      role's keys for STAFF, nothing for DOCTOR / PATIENT. Check with `can`. */
  permissions: Permission[];
  /** Name of the custom role a STAFF member holds; null for every other role. */
  roleName: string | null;
  /** The branches this member is limited to, or null for "every branch". Only
      STAFF can be limited; ADMIN / DOCTOR / PATIENT are always null. An empty
      array is a real state — limited, with no branch left. See branchScope. */
  branchIds: string[] | null;
  /** True when access comes from being a platform admin rather than from an
      actual membership in this clinic. Surfaced as a banner in the dashboard
      shell, so edits to someone else's clinic are never made unknowingly. */
  viaPlatformAdmin: boolean;
};

const clinicSelect = {
  id: true,
  slug: true,
  name: true,
  logoUrl: true,
  primaryColor: true,
  accentColor: true,
  kind: true,
} as const;

/** The signed-in user for a verified auth user id, or null without a Profile. */
export async function loadCurrentUser(id: string, email: string): Promise<CurrentUser | null> {
  const profile = await prisma.profile.findUnique({
    where: { id },
    select: { id: true, fullName: true, phone: true, isPlatformAdmin: true },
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

// ─── Permissions ──────────────────────────────────────────────────────────────

/** Does this context hold `permission`? Null-safe so actions can pass the raw
    result of getClinicContext(). */
export function can(ctx: ClinicContext, permission: Permission): boolean;
export function can(ctx: ClinicContext | null, permission: Permission): ctx is ClinicContext;
export function can(ctx: ClinicContext | null, permission: Permission): boolean {
  return !!ctx && ctx.permissions.includes(permission);
}

/** Holds at least one of `permissions`. */
export function canAny(ctx: ClinicContext, permissions: readonly Permission[]): boolean;
export function canAny(
  ctx: ClinicContext | null,
  permissions: readonly Permission[]
): ctx is ClinicContext;
export function canAny(ctx: ClinicContext | null, permissions: readonly Permission[]): boolean {
  return !!ctx && permissions.some((p) => ctx.permissions.includes(p));
}

/** The first dashboard section this context can open, or null when it holds
    nothing that has a page of its own. */
export function firstPermittedHref(ctx: ClinicContext): string | null {
  return PERMISSION_HOME.find((h) => ctx.permissions.includes(h.permission))?.href ?? null;
}

/**
 * A role's home, relative to the clinic's own host. Every clinic is served from
 * its own subdomain (see lib/clinic-url.ts), so no slug belongs in the path —
 * use clinicUrl(slug, roleHome(role)) when the redirect crosses hosts.
 */
export function roleHome(role: Role): string {
  // Staff share the admin dashboard; /admin itself forwards them to the first
  // section their role can open.
  if (role === Role.ADMIN || role === Role.STAFF) return "/admin";
  if (role === Role.DOCTOR) return "/doctor";
  // Patients have no dashboard: their home is the clinic's landing page, which
  // shows their appointments, history and records inline and carries the chat
  // assistant + booking. See the removal of app/(clinic)/dashboard.
  return "/";
}

/** A user's first clinic membership, used to route them in from the root domain. */
export async function firstMembership(
  userId: string
): Promise<{ role: Role; slug: string } | null> {
  const membership = await prisma.clinicMember.findFirst({
    where: { userId, clinic: { isActive: true } },
    orderBy: { createdAt: "asc" },
    select: { role: true, clinic: { select: { slug: true } } },
  });
  return membership ? { role: membership.role, slug: membership.clinic.slug } : null;
}
