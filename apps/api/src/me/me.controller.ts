import { Controller, Get } from "@nestjs/common";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { ClinicMember, Ctx } from "../auth/access.decorators";

@Controller("me")
export class MeController {
  /** Who the caller is in this host's clinic, and what they may do there. */
  @Get()
  @ClinicMember()
  me(@Ctx() ctx: ClinicContext): ClinicContext {
    return ctx;
  }
}
