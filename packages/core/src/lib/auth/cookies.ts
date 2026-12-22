import { rootOrigin } from "../clinic-url";

// Names and settings of our auth cookies. No server-only imports: the web
// middleware reads these too.

/** The signed-in session. Host-only (no Domain), so each clinic's site has its own. */
export const SESSION_COOKIE = "clinica_session";
/** Ties a sign-up's emailed code to the browser that started it. */
export const SIGNUP_COOKIE = "clinica_signup";

export const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: rootOrigin().startsWith("https:"),
  path: "/",
} as const;
