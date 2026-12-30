import { Controller, Get, Query } from "@nestjs/common";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as Admin from "@clinica/core/server/screens/admin";
import { ClinicMember, Ctx, RequirePermission } from "../auth/access.decorators";
import { branchSchema, type BranchQuery } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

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
  home(@Ctx() ctx: ClinicContext, @Query(new ZodPipe(branchSchema)) { branch }: BranchQuery) {
    return Admin.dashboardPage(ctx, branch);
  }

  @Get("reports")
  reports(@Ctx() ctx: ClinicContext, @Query(new ZodPipe(branchSchema)) { branch }: BranchQuery) {
    return Admin.reportsPage(ctx, branch);
  }
}
