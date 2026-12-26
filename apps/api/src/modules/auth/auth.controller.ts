import {
  Body,
  Controller,
  Get,
  HttpCode,
  Logger,
  NotFoundException,
  Post,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import type { Request, Response } from "express";
import type { z } from "zod";
import { findActiveClinic } from "@clinica/core/lib/auth-context";
import { AUTH_COOKIE_OPTIONS, SESSION_COOKIE, SIGNUP_COOKIE } from "@clinica/core/lib/auth/cookies";
import {
  forgotPasswordSchema,
  linkSchema,
  loginSchema,
  registerSchema,
  setPasswordSchema,
  signupEmailSchema,
  tokenSchema,
  verifyOtpSchema,
} from "@clinica/core/lib/validations/auth";
import { findAuthLink } from "@clinica/core/lib/auth/links";
import * as Auth from "@clinica/core/server/services/auth";
import { ZodPipe } from "../../core/http/zod.pipe";
import { Public } from "./access.decorators";
import { clientIp, readCookie, tenantSlug } from "../../core/http/request";

const DAY_MS = 24 * 60 * 60_000;
// The database decides when a session ends; the cookie just has to outlive it.
const SESSION_COOKIE_AGE = 365 * DAY_MS;
const SIGNUP_COOKIE_AGE = DAY_MS;

const passwordSchema = setPasswordSchema.and(tokenSchema);

/**
 * Signing in and out, for the clinic whose site the request came to (the root
 * domain: platform admins). Answers `{ redirectTo }`, or `{ error }`.
 */
@Controller("auth")
@Public()
export class AuthController {
  private readonly logger = new Logger("Auth");

  @Post("login")
  @HttpCode(200)
  async login(
    @Body(new ZodPipe(loginSchema)) body: z.infer<typeof loginSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ) {
    const clinic = await hostClinic(req);
    return answer(res, await Auth.signIn({ ...body, clinic, ip: clientIp(req) }));
  }

  @Post("logout")
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await Auth.signOut(readCookie(req, SESSION_COOKIE));
    res.clearCookie(SESSION_COOKIE, AUTH_COOKIE_OPTIONS);
    return { redirectTo: "/login" };
  }

  @Post("register")
  @HttpCode(200)
  async register(
    @Body(new ZodPipe(registerSchema)) input: z.infer<typeof registerSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await Auth.startSignup({
      clinic: await requireClinic(req),
      input,
      signupToken: readCookie(req, SIGNUP_COOKIE),
      ip: clientIp(req),
    });
    return answer(res, result);
  }

  @Post("register/resend")
  @HttpCode(200)
  async resend(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await Auth.resendSignupCode({
      clinic: await requireClinic(req),
      signupToken: readCookie(req, SIGNUP_COOKIE),
    });
    return result.ok ? { retryAfter: result.retryAfter } : answer(res, result);
  }

  /** Seconds until another code may be emailed to this address. */
  @Get("register/resend")
  async resendIn(
    @Req() req: Request,
    @Query(new ZodPipe(signupEmailSchema)) { email }: z.infer<typeof signupEmailSchema>
  ) {
    const clinic = await requireClinic(req);
    return { retryAfter: await Auth.signupCodeCooldown(clinic.id, email) };
  }

  @Post("register/verify")
  @HttpCode(200)
  async verify(
    @Body(new ZodPipe(verifyOtpSchema)) body: z.infer<typeof verifyOtpSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await Auth.verifySignup({
      clinic: await requireClinic(req),
      code: body.token,
      signupToken: readCookie(req, SIGNUP_COOKIE),
    });
    if (result.ok) res.clearCookie(SIGNUP_COOKIE, AUTH_COOKIE_OPTIONS);
    return answer(res, result);
  }

  @Post("forgot-password")
  @HttpCode(200)
  async forgotPassword(
    @Body(new ZodPipe(forgotPasswordSchema)) { email }: z.infer<typeof forgotPasswordSchema>,
    @Req() req: Request
  ) {
    const clinic = await hostClinic(req);
    // Not awaited: the time it takes would tell whether the account exists.
    Auth.requestPasswordReset({ clinic, email, ip: clientIp(req) }).catch((e) =>
      this.logger.error(e instanceof Error ? e.stack : e)
    );
    return { sent: true };
  }

  /** Whether an emailed link still works, before its page shows a form. */
  @Post("links/check")
  @HttpCode(200)
  async checkLink(@Body(new ZodPipe(linkSchema)) { token, kind }: z.infer<typeof linkSchema>) {
    return { valid: (await findAuthLink(token, kind)) !== null };
  }

  @Post("password")
  @HttpCode(200)
  async password(
    @Body(new ZodPipe(passwordSchema)) body: z.infer<typeof passwordSchema>,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await Auth.setPassword(body);
    // Every session of the account just ended; drop this browser's too.
    if (result.ok) res.clearCookie(SESSION_COOKIE, AUTH_COOKIE_OPTIONS);
    return answer(res, result);
  }

  @Post("confirm-email")
  @HttpCode(200)
  async confirmEmail(
    @Body(new ZodPipe(tokenSchema)) { token }: z.infer<typeof tokenSchema>,
    @Res({ passthrough: true }) res: Response
  ) {
    return answer(res, await Auth.confirmEmailChange(token));
  }
}

/** The host's clinic, or null on the root domain. An unknown clinic is a 404,
 *  never a fallback to the platform's own login. */
async function hostClinic(req: Request) {
  const slug = tenantSlug(req);
  if (!slug) return null;
  const clinic = await findActiveClinic(slug);
  if (!clinic) throw new NotFoundException("العيادة غير موجودة.");
  return clinic;
}

async function requireClinic(req: Request) {
  const clinic = await hostClinic(req);
  if (!clinic) throw new NotFoundException("العيادة غير موجودة.");
  return clinic;
}

/** Stores the tokens in cookies: they never appear in the response itself. */
function answer(res: Response, result: Auth.AuthResult) {
  if (!result.ok) {
    const { status, error, retryAfter, needsLogin } = result;
    res.status(status);
    return { error, retryAfter, needsLogin };
  }
  const { redirectTo, sessionToken, signupToken } = result;
  if (sessionToken) {
    res.cookie(SESSION_COOKIE, sessionToken, {
      ...AUTH_COOKIE_OPTIONS,
      maxAge: SESSION_COOKIE_AGE,
    });
  }
  if (signupToken) {
    res.cookie(SIGNUP_COOKIE, signupToken, { ...AUTH_COOKIE_OPTIONS, maxAge: SIGNUP_COOKIE_AGE });
  }
  return { redirectTo };
}
