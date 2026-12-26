import {
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from "@nestjs/common";
import type { Refused, Result } from "@clinica/core/server/services/_result";

/** A service's answer as a response: its data, or 422 with its (Arabic) reason. A service
 *  that says why it refused gets that status instead, as in `allowed`. */
export function unwrap<T>(result: Result<T> | Refused): T {
  if ("reason" in result) allowed(result);
  if (!result.ok) throw new UnprocessableEntityException(result.error);
  return result.data;
}

/** 404 unless the row is there for this member: `mustFind(await doctorInScope(…), "…")`. */
export function mustFind(found: boolean, message: string): void {
  if (!found) throw new NotFoundException(message);
}

/** What an access check granted, or a 403 / 404: `allowed(await authorize…(ctx, id))`. */
export function allowed<T extends { ok: true }>(access: T | Refused): T {
  if (access.ok) return access;
  if (access.reason === "missing") throw new NotFoundException(access.error);
  throw new ForbiddenException(access.error);
}
