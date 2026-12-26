import { UnprocessableEntityException } from "@nestjs/common";
import type { Result } from "@clinica/core/server/services/_result";

/** A service's answer as a response: its data, or 422 with its (Arabic) reason. */
export function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new UnprocessableEntityException(result.error);
  return result.data;
}
