import type { Request } from "express";
import { tenantFromHost } from "@clinica/core/lib/clinic-url";
import {
  findActiveClinic,
  type ClinicContext,
  type ClinicSummary,
  type CurrentUser,
} from "@clinica/core/lib/auth-context";

/** What AccessGuard resolved, for the param decorators to hand to handlers. */
export interface ApiRequest extends Request {
  access?: { user: CurrentUser | null; clinic: ClinicSummary | null; ctx: ClinicContext | null };
}

/** The host the browser asked for. The proxy (and Next's internal calls) put it
 *  on `x-forwarded-host`; see apps/web/middleware.ts for why it comes first. */
export function publicHost(req: Request): string | undefined {
  const forwarded = req.headers["x-forwarded-host"];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0].trim();
  return first || req.headers.host;
}

/** The clinic slug always comes from the host. A client-sent `x-clinic-slug` is
 *  ignored: only the web middleware may stamp that header, for Next itself. */
export function tenantSlug(req: Request): string | null {
  return tenantFromHost(publicHost(req));
}

/** The active clinic whose address was called; null on the main site. */
export async function hostClinic(req: Request): Promise<ClinicSummary | null> {
  const slug = tenantSlug(req);
  return slug ? findActiveClinic(slug) : null;
}

/**
 * CSRF check. Clinics are sibling subdomains, so SameSite cookies do NOT stop a
 * page on one clinic's host from posting to another's. Browsers always send
 * Origin on writes; it must be this very host. Server-to-server calls send none.
 */
export function isCrossOriginWrite(req: Request): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return false;
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    return new URL(origin).host !== publicHost(req)?.toLowerCase();
  } catch {
    return true; // "null" and other opaque origins
  }
}

/** The browser's address, for rate limits. The proxy in front (Vercel, Caddy)
 *  writes `x-forwarded-for` itself, so its first entry isn't the client's word. */
export function clientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0].trim();
  return first || req.socket.remoteAddress || "unknown";
}

export function readCookie(req: Request, name: string): string | undefined {
  for (const pair of req.headers.cookie?.split(";") ?? []) {
    const eq = pair.indexOf("=");
    // Our tokens are base64url, so there is nothing to decode.
    if (eq > 0 && pair.slice(0, eq).trim() === name) return pair.slice(eq + 1).trim();
  }
  return undefined;
}
