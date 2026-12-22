import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@clinica/core/lib/auth/cookies";
import { TENANT_HEADER, tenantFromHost } from "@clinica/core/lib/clinic-url";

// The app has ONE set of routes; the Host decides which clinic they belong to.
// Nothing is rewritten and nothing is redirected between hosts here — the
// middleware only resolves the clinic from the subdomain, stamps it on the
// request (TENANT_HEADER) for the app to read, and gates access.

// Public routes on the ROOT domain: marketing and the platform-admin sign-in.
const PUBLIC_ROOT_ROUTES = [
  "/",
  "/login",
  "/forgot-password",
  "/reset-password",
  "/set-password",
  "/confirm-email",
];

// A clinic's public surface, as seen on its own subdomain: the landing page and
// its own login/register. Everything deeper (/admin, /doctor, /dashboard…)
// stays authenticated.
const PUBLIC_TENANT_ROUTES = [
  "/",
  "/login",
  "/register",
  "/verify-otp",
  "/forgot-password",
  "/reset-password",
  "/set-password",
  "/confirm-email",
];

// Routes that only exist inside a clinic. On the root domain they are not a
// 404 to be discovered — the visitor is simply sent to the marketing page.
//
// The mirror case, /platform on a clinic host, is handled in the platform layout
// instead: a cross-host redirect from middleware is unreliable, because
// `nextUrl` carries the server's own origin in dev, so Next rewrites the
// Location back to a relative path and the request bounces here in a loop.
const TENANT_ONLY_PREFIXES = [
  "/admin",
  "/doctor",
  "/profile",
  "/appointments",
  "/register",
  "/verify-otp",
];

// Routes that accept unauthenticated guest requests (no session at
// all) — the route handler itself scopes what a guest can do. `/api/inngest` is
// called by Inngest (sync + function invocations) with no session; it
// is secured instead by Inngest's request-signature verification (signing key),
// so it must bypass the auth redirect or the sync request lands on /login.
// `/api/cron/process-debounce` is called by Supabase pg_cron (via pg_net) with no
// session; it is secured by a CRON_SECRET bearer token in the handler.
const PUBLIC_API_ROUTES = [
  "/api/meta/whatsapp/webhook",
  // Evolution API (unofficial WhatsApp) — clinic identified + gated by URL token.
  "/api/evolution/webhook",
  "/api/agent/chat",
  "/api/inngest",
  "/api/cron/process-debounce",
  // Team-alert sweep (#89) — CRON_SECRET bearer, like the debounce processor.
  "/api/cron/staff-alerts",
  // Served by the NestJS API (see next.config.ts), whose own guard checks the
  // session. It must answer 401, not a redirect to the login page.
  "/api/realtime",
  "/api/auth/",
];

// API handlers scope themselves (the WhatsApp webhook identifies its clinic by
// token) and emailed auth links must resolve on whichever host they were built
// for, so neither is gated on which host it arrived at.
const HOST_AGNOSTIC_PREFIXES = ["/api/", "/auth/"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // `x-forwarded-host` before `host`: when a server action calls redirect() to an
  // app-relative path, Next re-fetches that path internally to stream it back with
  // the action response, and that fetch goes to the server's own origin — so `host`
  // arrives as the internal origin and the clinic subdomain is gone. The original
  // public host survives on `x-forwarded-host`. Without this, the first render after
  // login resolves to no clinic at all.
  const tenant = tenantFromHost(
    request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  );

  // Stamping the tenant here — and deleting it otherwise — is what makes the header
  // trustworthy: a client can't inject its own.
  const requestHeaders = new Headers(request.headers);
  if (tenant) requestHeaders.set(TENANT_HEADER, tenant);
  else requestHeaders.delete(TENANT_HEADER);

  // The patient dashboard has been removed — a patient's home is now the clinic's
  // landing page (`/`), which shows their appointments, history and records and
  // carries the chat assistant + booking. Redirect any surviving /dashboard*
  // link (bookmarks, older emailed links) to the landing page on the same host.
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  const isHostAgnostic = HOST_AGNOSTIC_PREFIXES.some((p) => pathname.startsWith(p));

  if (!isHostAgnostic) {
    const isTenantOnly = TENANT_ONLY_PREFIXES.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`)
    );
    if (!tenant && isTenantOnly) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // Only whether there is a cookie: a quick way to the login page for visitors
  // without one. Whether it is a real session, and what it may open, is checked by
  // every page, action and route itself (lib/auth.ts).
  const hasSession = request.cookies.has(SESSION_COOKIE);

  const isPublic =
    pathname.startsWith("/auth/") ||
    (tenant ? PUBLIC_TENANT_ROUTES.includes(pathname) : PUBLIC_ROOT_ROUTES.includes(pathname));
  const isPublicApi = PUBLIC_API_ROUTES.some((r) => pathname.startsWith(r));

  if (!hasSession && !isPublic && !isPublicApi) {
    // Stays on the current host, so a clinic visitor lands on that clinic's login.
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.png|landing/|.*\\.svg).*)"],
};
