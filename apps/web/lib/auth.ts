import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { clinicUrl } from "@clinica/core/lib/clinic-url";
import {
  canAny,
  findActiveClinic,
  firstMembership,
  loadCurrentUser,
  resolveClinicContext,
  roleHome,
  type ClinicContext,
  type ClinicSummary,
  type CurrentUser,
} from "@clinica/core/lib/auth-context";
import type { Permission } from "@clinica/core/lib/permissions";
import { getTenantSlug } from "@/lib/tenant";
import type { Role } from "@prisma/client";

export {
  can,
  canAny,
  firstMembership,
  firstPermittedHref,
  roleHome,
} from "@clinica/core/lib/auth-context";
export type { ClinicContext, ClinicSummary, CurrentUser } from "@clinica/core/lib/auth-context";

// The Next.js side of auth/tenancy: session cookies, host and redirects. The rules
// themselves are framework-free in @clinica/core/lib/auth-context. Identity lives on Profile; the per-clinic
// role lives on ClinicMember.
//
// The clinic is ALWAYS resolved from the request's host (see lib/tenant.ts) —
// never from a URL segment or a cookie — so pages, layouts and server actions
// all agree on which clinic they're in without passing a slug around.

// ─── Identity ───────────────────────────────────────────────────────────────

// `cache` dedupes per request: a layout and its page both asking who the user is
// (or which clinic this is) costs one round trip, not two.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  return loadCurrentUser(user.id, user.email ?? "");
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// ─── Clinic (tenant) access ───────────────────────────────────────────────────

/**
 * The active clinic for this request's host, or null on the root domain (and
 * for a subdomain with no matching active clinic). No auth involved — use it
 * for public surfaces like the clinic landing page and the auth screens.
 */
export const getHostClinic = cache(async (): Promise<ClinicSummary | null> => {
  const slug = await getTenantSlug();
  if (!slug) return null;
  return findActiveClinic(slug);
});

/**
 * Same, but a subdomain that names no active clinic is a 404 rather than a
 * silent fallback to the platform's own page. For public pages that render
 * differently per host — null still means "this is the root domain".
 */
export async function getHostClinicOrNotFound(): Promise<ClinicSummary | null> {
  const clinic = await getHostClinic();
  if (!clinic && (await getTenantSlug())) notFound();
  return clinic;
}

/**
 * The host's clinic plus the current user's role in it, or null when there's no
 * clinic host, no session, or no access. Non-redirecting — server actions use
 * this and return an error instead of navigating.
 */
export async function getClinicContext(): Promise<ClinicContext | null> {
  const [user, clinic] = await Promise.all([getCurrentUser(), getHostClinic()]);
  if (!user || !clinic) return null;

  return resolveClinicContext(user, clinic);
}

/**
 * Authorizes the current user for this host's clinic, redirecting rather than
 * returning null: to the clinic's login when there's no access, or to the
 * user's own role home when `roles` excludes them.
 */
export async function requireClinicMember(roles?: Role[]): Promise<ClinicContext> {
  const ctx = await getClinicContext();
  // Either not signed in, not a member, or this isn't a clinic host at all.
  // Rejecting to /login reveals nothing about which of those it was.
  if (!ctx) redirect("/login");
  if (roles && !roles.includes(ctx.role)) redirect(roleHome(ctx.role));
  return ctx;
}

// ─── Permissions ──────────────────────────────────────────────────────────────

/**
 * Page guard: the caller must hold `permission` (any one of them, when given a
 * list) in this host's clinic. Redirects like requireClinicMember — a member
 * without it goes back to their own home, which for staff is the first section
 * they can open.
 */
export async function requirePermission(
  permission: Permission | readonly Permission[]
): Promise<ClinicContext> {
  const ctx = await requireClinicMember();
  const wanted = typeof permission === "string" ? [permission] : permission;
  if (!wanted.some((p) => ctx.permissions.includes(p))) redirect(roleHome(ctx.role));
  return ctx;
}

/** Non-redirecting twin for server actions: the context, or null if not allowed. */
export async function getPermittedContext(
  permission: Permission | readonly Permission[]
): Promise<ClinicContext | null> {
  const ctx = await getClinicContext();
  const wanted = typeof permission === "string" ? [permission] : permission;
  return canAny(ctx, wanted) ? ctx : null;
}

export async function requirePlatformAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.profile.isPlatformAdmin) redirect("/login");
  return user;
}

// ─── Redirect helpers ─────────────────────────────────────────────────────────

/**
 * Where a signed-in user continues to from the ROOT domain: the platform
 * console for platform admins, otherwise their clinic's subdomain (multi-clinic
 * users get their first clinic for now — a picker can come later). Absolute,
 * because it crosses hosts.
 */
export async function continueHrefFor(user: CurrentUser): Promise<string> {
  if (user.profile.isPlatformAdmin) return "/platform";
  const membership = await firstMembership(user.id);
  return membership ? clinicUrl(membership.slug, roleHome(membership.role)) : "/login";
}

/**
 * Sends a user from the root domain into their clinic. Called right after a
 * platform-side login, so it has to cross hosts — hence an absolute URL.
 */
export async function redirectToUserClinic(
  userId: string,
  isPlatformAdmin: boolean
): Promise<never> {
  if (isPlatformAdmin) redirect("/platform");

  const membership = await firstMembership(userId);
  if (!membership) redirect("/login");
  redirect(clinicUrl(membership.slug, roleHome(membership.role)));
}
