import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import {
  canAny,
  roleHome,
  type ClinicContext,
  type ClinicSummary,
  type CurrentUser,
} from "@clinica/core/lib/access";
import type { Permission } from "@clinica/core/lib/permissions";
import type { sessionView } from "@clinica/core/server/screens/session";
import { api, dataOrThrow } from "@/lib/api";
import { getTenantSlug } from "@/lib/tenant";
import type { AuthTokenKind, Role } from "@prisma/client";

export { can, canAny, firstPermittedHref, roleHome } from "@clinica/core/lib/access";
export type { ClinicContext, ClinicSummary, CurrentUser } from "@clinica/core/lib/access";

// The Next.js side of auth/tenancy: who the API says this is, and redirects. An account
// belongs to one clinic (User.clinicId); its role there lives on ClinicMember.
//
// The clinic is ALWAYS resolved from the request's host (see lib/tenant.ts) —
// never from a URL segment or a cookie — so pages, layouts and server actions
// all agree on which clinic they're in without passing a slug around.

// ─── Identity ───────────────────────────────────────────────────────────────

/** Who is asking and on which clinic's site: one call per request, however many layouts
 *  and pages ask (`cache`). Throws if the API can't answer, since "signed out" would send
 *  everyone to the login page. */
const getSession = cache(async () =>
  dataOrThrow(await api.get<Awaited<ReturnType<typeof sessionView>>>("session"))
);

export async function getCurrentUser(): Promise<CurrentUser | null> {
  return (await getSession()).user;
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Where a signed-in visitor of this host belongs, or null to show them the login
 * form: signed out, or no longer a member here (signing in again sorts that out).
 */
export async function signedInHome(): Promise<string | null> {
  if (await getTenantSlug()) {
    const ctx = await getClinicContext();
    return ctx && roleHome(ctx.role);
  }
  return (await getCurrentUser()) ? "/platform" : null;
}

/** For the pages behind emailed links: the link's token, if it is still good. */
export async function requireAuthLink(
  token: string | string[] | undefined,
  kind: AuthTokenKind
): Promise<string> {
  if (typeof token !== "string") redirect("/auth/error");
  const res = await api.post<{ valid: boolean }>("auth/links/check", { token, kind });
  // 400: not even shaped like one of ours.
  if (!res.ok && res.status !== 400) throw new Error(res.error);
  if (!res.ok || !res.data.valid) redirect("/auth/error");
  return token;
}

// ─── Clinic (tenant) access ───────────────────────────────────────────────────

/**
 * The active clinic for this request's host, or null on the root domain (and
 * for a subdomain with no matching active clinic). No auth involved — use it
 * for public surfaces like the clinic landing page and the auth screens.
 */
export async function getHostClinic(): Promise<ClinicSummary | null> {
  // The platform's own site has no clinic to ask about.
  if (!(await getTenantSlug())) return null;
  return (await getSession()).clinic;
}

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
  const { user, clinic, member } = await getSession();
  return user && clinic && member && { user, clinic, ...member };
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
