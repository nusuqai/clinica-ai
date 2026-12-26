import "server-only";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE } from "@clinica/core/lib/auth/cookies";
import type { Json } from "@clinica/core/lib/json";

// How pages and server actions reach the NestJS API (apps/api). A page gets its data with
// `load`; an action only passes the call on and refreshes the pages that show the result.
// Who may see or do what, and whether the input is valid, is decided by the API.

const API_URL = process.env.API_URL ?? "http://localhost:4000";
const TIMEOUT_MS = 60_000;

interface CallOptions {
  /** For calls that wait on something slow. Default: a minute. */
  timeoutMs?: number;
}

/** `error` is Arabic and can be shown as it is. `details`: what a route adds to it. */
export type ApiResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; details?: Record<string, string> };

const UNREACHABLE = "تعذّر الاتصال بالخادم. حاول مرة أخرى.";

/** Calls the API as the signed-in user, on the clinic this request came to. */
async function call<T>(
  method: string,
  path: string,
  body?: unknown,
  { timeoutMs = TIMEOUT_MS }: CallOptions = {}
): Promise<ApiResult<T>> {
  const [jar, incoming] = await Promise.all([cookies(), headers()]);
  const session = jar.get(SESSION_COOKIE)?.value;
  const host = incoming.get("x-forwarded-host") ?? incoming.get("host");
  const ip = incoming.get("x-forwarded-for");
  try {
    const res = await fetch(`${API_URL}/api/${path}`, {
      method,
      headers: {
        ...(session && { cookie: `${SESSION_COOKIE}=${session}` }),
        // The API finds the clinic from it.
        ...(host && { "x-forwarded-host": host }),
        ...(ip && { "x-forwarded-for": ip }),
        ...(body !== undefined && { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : undefined;
    if (res.ok) return { ok: true, data: data as T };
    return {
      ok: false,
      status: res.status,
      error: data?.error ?? UNREACHABLE,
      details: data?.details,
    };
  } catch (e) {
    console.error(`[api] ${method} failed:`, e);
    return { ok: false, status: 503, error: UNREACHABLE };
  }
}

export const api = {
  get: <T>(path: string) => call<T>("GET", path),
  post: <T = void>(path: string, body?: unknown, options?: CallOptions) =>
    call<T>("POST", path, body, options),
  put: <T = void>(path: string, body?: unknown) => call<T>("PUT", path, body),
  patch: <T = void>(path: string, body?: unknown) => call<T>("PATCH", path, body),
  delete: <T = void>(path: string) => call<T>("DELETE", path),
};

/**
 * Builds a path from values the browser sent: route`team/roles/${id}`. Escaped, so an
 * "id" with a slash or dots in it can't turn into another route.
 */
export function route(parts: TemplateStringsArray, ...values: string[]): string {
  return parts.reduce((path, part, i) => {
    const value = encodeURIComponent(String(values[i - 1]));
    return path + (/^\.{1,2}$/.test(value) ? "-" : value) + part;
  });
}

/** The path with the filters that are set: withQuery("doctors", { query, page }). */
export function withQuery(path: string, filters: object): string {
  const set = Object.entries(filters).filter(([, value]) => value != null && value !== "");
  return set.length ? `${path}?${new URLSearchParams(set)}` : path;
}

/** What a screen function answers, found or not, once it was found. */
type ScreenData<Answer> = [Extract<Answer, { ok: true }>] extends [never]
  ? Answer
  : Extract<Answer, { ok: true }> extends { data: infer Data }
    ? Data
    : never;

/**
 * A page's data: the answer of the route that serves `Screen` (packages/core/src/server/
 * screens). What isn't there for this person is a 404 page, and an area that isn't theirs
 * sends them home. A failure is the error page, never an empty list.
 */
export async function load<Screen extends (...args: never[]) => unknown>(
  path: string
): Promise<Json<ScreenData<Awaited<ReturnType<Screen>>>>> {
  const res = await api.get<Json<ScreenData<Awaited<ReturnType<Screen>>>>>(path);
  if (res.ok) return res.data;
  if (res.status === 401) redirect("/login");
  if (res.status === 403) redirect("/");
  if (res.status === 404) notFound();
  throw new Error(res.error);
}

/** The answer, or a thrown error: for lists, whose screens show a "try again" on one. */
export function dataOrThrow<T>(res: ApiResult<T>): T {
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

/** An action's answer to its component, after refreshing the pages (by their route, like
 *  "/doctor/appointments/[id]") that show what changed. */
export function done(
  res: ApiResult<unknown>,
  ...pages: string[]
): { success?: true; error?: string } {
  if (!res.ok) return { error: res.error };
  for (const page of pages) revalidatePath(page, "page");
  return { success: true };
}
