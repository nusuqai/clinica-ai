import {
  createParamDecorator,
  InternalServerErrorException,
  SetMetadata,
  type ExecutionContext,
} from "@nestjs/common";
import type { Role } from "@prisma/client";
import type { Permission } from "@clinica/core/lib/permissions";
import type { ApiRequest } from "../../core/http/request";

export type AccessRule =
  | { kind: "public" }
  | { kind: "signedIn" }
  | { kind: "platformAdmin" }
  | { kind: "member"; roles?: Role[] }
  | { kind: "permission"; anyOf: Permission[] };

export const ACCESS_RULE = "clinica:access-rule";
const rule = (r: AccessRule) => SetMetadata(ACCESS_RULE, r);

// Every route needs exactly one of these (on the handler or its controller).
// AccessGuard refuses a route that has none.

/** No session needed. The handler scopes itself (webhooks, guest chat, health). */
export const Public = () => rule({ kind: "public" });
/** Any signed-in user, on any host. */
export const SignedIn = () => rule({ kind: "signedIn" });
/** The platform console. */
export const PlatformAdmin = () => rule({ kind: "platformAdmin" });
/** A member of the host's clinic; optionally only some roles. */
export const ClinicMember = (...roles: Role[]) =>
  rule({ kind: "member", ...(roles.length ? { roles } : {}) });
/** Holds any one of these permissions in the host's clinic. */
export const RequirePermission = (...anyOf: [Permission, ...Permission[]]) =>
  rule({ kind: "permission", anyOf });

/** The caller's ClinicContext, on ClinicMember / RequirePermission routes. */
export const Ctx = createParamDecorator((_: unknown, host: ExecutionContext) =>
  must(host.switchToHttp().getRequest<ApiRequest>().access?.ctx, "Ctx")
);
/** The caller, on any route that requires a session. */
export const User = createParamDecorator((_: unknown, host: ExecutionContext) =>
  must(host.switchToHttp().getRequest<ApiRequest>().access?.user, "User")
);

function must<T>(value: T | null | undefined, name: string): T {
  if (value == null) {
    throw new InternalServerErrorException(`@${name}() used on a route that doesn't resolve it`);
  }
  return value;
}
