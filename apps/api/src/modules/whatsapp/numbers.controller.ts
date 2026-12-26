import { Controller, Get } from "@nestjs/common";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { whatsappNumbersPage } from "@clinica/core/server/screens/admin";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { NumberRoutes } from "./number-routes";

/** The clinic's own numbers. */
@Controller("whatsapp/numbers")
@RequirePermission("whatsapp")
export class NumbersController extends NumberRoutes {
  /** With the branches a number can be given to. */
  @Get()
  list(@Ctx() ctx: ClinicContext) {
    return whatsappNumbersPage(ctx);
  }
}
