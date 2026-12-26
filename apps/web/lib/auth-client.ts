// The browser's side of signing in and out: calls the API's /api/auth routes
// (apps/api/src/modules/auth/auth.controller.ts), which keep the session in a cookie
// scripts can't read.

interface AuthReply {
  error?: string;
  /** Seconds before another try makes sense. */
  retryAfter?: number;
  /** They already have an account here. */
  needsLogin?: boolean;
}

/**
 * Posts to `/api/auth/<path>`. When the answer is a page to go to, it goes there
 * and never returns, so the caller's button keeps loading until the page changes.
 * A full page load, because everything rendered so far belongs to the old session.
 */
export async function authRequest(path: string, body?: object): Promise<AuthReply> {
  let reply: AuthReply & { redirectTo?: string };
  try {
    const res = await fetch(`/api/auth/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    reply = await res.json();
    if (!res.ok && !reply.error) throw new Error(`HTTP ${res.status}`);
  } catch {
    return { error: "تعذّر الاتصال بالخادم. حاول مرة أخرى." };
  }
  if (reply.redirectTo) {
    window.location.assign(reply.redirectTo);
    return new Promise(() => {});
  }
  return reply;
}

/** For `<form action={signOut}>`. */
export async function signOut(): Promise<void> {
  await authRequest("logout");
}
