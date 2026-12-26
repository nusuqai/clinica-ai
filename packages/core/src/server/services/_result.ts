export type Result<T = void> = { ok: true; data: T } | { ok: false; error: string };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function err(error: string): { ok: false; error: string } {
  return { ok: false, error };
}
