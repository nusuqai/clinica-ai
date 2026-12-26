export type Result<T = void> = { ok: true; data: T } | { ok: false; error: string };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function err(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

/** Why an access check refused: `missing` when, for this caller, there is no such row. */
export interface Refused {
  ok: false;
  reason: "forbidden" | "missing";
  error: string;
}

export const FORBIDDEN: Refused = { ok: false, reason: "forbidden", error: "غير مصرح" };
export const missing = (error: string): Refused => ({ ok: false, reason: "missing", error });
