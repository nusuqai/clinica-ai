import { Controller, Get } from "@nestjs/common";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as Admin from "@clinica/core/server/screens/admin";
import { ClinicMember, Ctx, RequirePermission } from "../auth/access.decorators";

@Controller("dashboard")
@RequirePermission("reports")
export class DashboardController {
  /** The menu's counters, around every page. */
  @Get("shell")
  @ClinicMember("ADMIN", "STAFF")
  shell(@Ctx() ctx: ClinicContext) {
    return Admin.adminShell(ctx);
  }

  @Get()
  home(@Ctx() ctx: ClinicContext) {
    return Admin.dashboardPage(ctx);
  }

  @Get("reports")
  reports(@Ctx() ctx: ClinicContext) {
    return Admin.reportsPage(ctx);
  }
}
