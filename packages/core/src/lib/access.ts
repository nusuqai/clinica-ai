import type { ClinicKind, Role } from "@prisma/client";
import { PERMISSION_HOME, type Permission } from "./permissions";

// Who is asking, in which clinic, and what they may do there. No database here, so the
// web app and the mobile app can use it on what the API answered; auth-context.ts is
// where the API works it out.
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
  description: string | null;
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
  if (role === "ADMIN" || role === "STAFF") return "/admin";
  if (role === "DOCTOR") return "/doctor";
  // Patients have no dashboard: their home is the clinic's landing page, which
  // shows their appointments, history and records inline and carries the chat
  // assistant + booking. See the removal of app/(clinic)/dashboard.
  return "/";
}
