import { Injectable } from "@nestjs/common";
import type { Request } from "express";
import type { CurrentUser } from "@clinica/core/lib/auth-context";
import { SESSION_COOKIE } from "@clinica/core/lib/auth/cookies";
import { resolveSession } from "@clinica/core/server/services/auth";
import { readCookie, tenantSlug } from "../../core/http/request";

/** Who is signed in. Abstract so tests can sign anyone in without a password. */
export abstract class SessionService {
  abstract verify(req: Request): Promise<CurrentUser | null>;
}

@Injectable()
export class CookieSessionService extends SessionService {
  verify(req: Request): Promise<CurrentUser | null> {
    return resolveSession(readCookie(req, SESSION_COOKIE), tenantSlug(req));
  }
}
