import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { canAny, findActiveClinic, resolveClinicContext } from "@clinica/core/lib/auth-context";
import { ACCESS_RULE, type AccessRule } from "./access.decorators";
import { isCrossOriginWrite, tenantSlug, type ApiRequest } from "../../core/http/request";
import { SessionService } from "./session.service";

/**
 * The only door into the API, applied to every route. It resolves the user from
 * the session and the clinic from the host, then checks the route's rule. The
 * rules themselves are core's, shared with the web app.
 */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const rule = this.reflector.getAllAndOverride<AccessRule | undefined>(ACCESS_RULE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!rule) {
      // Fail closed: forgetting the decorator must never publish a route.
      throw new InternalServerErrorException(
        `${context.getClass().name}.${context.getHandler().name} declares no access rule`
      );
    }
    const req = context.switchToHttp().getRequest<ApiRequest>();
    // Public routes too: signing in is one, and must not be done from another site.
    if (isCrossOriginWrite(req)) throw new ForbiddenException("غير مصرح");
    if (rule.kind === "public") return true;

    const user = await this.sessions.verify(req);
    if (!user) throw new UnauthorizedException("يجب تسجيل الدخول أولاً");
    req.access = { user, clinic: null, ctx: null };

    if (rule.kind === "signedIn") return true;
    if (rule.kind === "platformAdmin") {
      if (!user.profile.isPlatformAdmin) throw new ForbiddenException("غير مصرح");
      return true;
    }

    const slug = tenantSlug(req);
    const clinic = slug ? await findActiveClinic(slug) : null;
    if (!clinic) throw new NotFoundException("العيادة غير موجودة.");
    const ctx = await resolveClinicContext(user, clinic);
    if (!ctx) throw new ForbiddenException("غير مصرح");
    req.access = { user, clinic, ctx };

    const allowed =
      rule.kind === "permission"
        ? canAny(ctx, rule.anyOf)
        : !rule.roles || rule.roles.includes(ctx.role);
    if (!allowed) throw new ForbiddenException("غير مصرح");
    return true;
  }
}
