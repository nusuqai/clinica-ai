/**
 * Clinic URLs are host-based: every clinic lives on its own subdomain of
 * NEXT_PUBLIC_ROOT_DOMAIN — e.g. `demo.clinica-ai.nusuqai.com`, or
 * `demo.localhost:3000` in dev (browsers resolve *.localhost to 127.0.0.1 with
 * no hosts-file entry).
 *
 * The subdomain IS the route: the app has one set of pages (/, /login, /admin,
 * /doctor, /dashboard …) and the host decides which clinic they belong to.
 * Nothing is rewritten or redirected — the middleware just resolves the clinic
 * from the Host header and hands it to the app on a request header.
 *
 * So inside a clinic every link is plain and root-relative ("/admin"). Only
 * cross-host links — the root domain sending a user into their clinic, or a
 * clinic linking back to the platform — need an absolute URL; build those here.
 *
 * No server-only imports: this is used by the edge middleware too.
 */

export const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000";

/**
 * Request header the middleware stamps with the clinic subdomain, so server
 * components and server actions (which never see the Host directly) can resolve
 * the tenant. Always set by the middleware — and stripped when absent — so an
 * incoming request can never spoof it.
 */
export const TENANT_HEADER = "x-clinic-slug";

/**
 * Request header the middleware stamps with the request's path, so the root
 * layout can set `<html lang dir>` for a clinic website in another language.
 * Always overwritten by the middleware, like TENANT_HEADER.
 */
export const PATH_HEADER = "x-request-path";

/** Local dev runs over http; everything else is https. */
function protocolFor(host: string): "http" | "https" {
  const name = host.split(":")[0];
  return name === "localhost" || name === "127.0.0.1" ? "http" : "https";
}

/** `https://{ROOT_DOMAIN}` — the platform host, no trailing slash. */
export function rootOrigin(): string {
  return `${protocolFor(ROOT_DOMAIN)}://${ROOT_DOMAIN}`;
}

/** A clinic's public host — `{slug}.{ROOT_DOMAIN}`, dev port included. */
export function clinicHost(slug: string): string {
  return `${slug}.${ROOT_DOMAIN}`;
}

/** `https://{slug}.{ROOT_DOMAIN}` — no trailing slash. */
export function clinicOrigin(slug: string): string {
  return `${protocolFor(ROOT_DOMAIN)}://${clinicHost(slug)}`;
}

/** Absolute URL to `path` inside a clinic, e.g. clinicUrl("demo", "/admin"). */
export function clinicUrl(slug: string, path = "/"): string {
  return `${clinicOrigin(slug)}${path === "/" ? "" : path}`;
}

/**
 * The clinic subdomain carried by a Host header, or null when the request is
 * for the root domain itself (marketing, /platform), a Vercel preview URL, or
 * anything not under the root domain.
 */
export function tenantFromHost(host: string | null | undefined): string | null {
  if (!host) return null;
  const hostname = host.split(":")[0].toLowerCase();
  const root = ROOT_DOMAIN.split(":")[0].toLowerCase();

  // Preview/production *.vercel.app deployments carry no tenant.
  if (hostname.endsWith(".vercel.app")) return null;
  if (hostname === root) return null;
  if (!hostname.endsWith(`.${root}`)) return null;

  const sub = hostname.slice(0, -(root.length + 1));
  // `www` is the root site, and a dotted remainder is a deeper level we don't
  // serve (the wildcard cert covers one level only).
  if (!sub || sub === "www" || sub.includes(".")) return null;
  return sub;
}
