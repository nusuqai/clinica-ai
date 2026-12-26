import { Controller, Get } from "@nestjs/common";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { aiSettingsPage } from "@clinica/core/server/screens/admin";
import { getClinicAiUsage } from "@clinica/core/server/services/aiReports";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { AiSettingRoutes } from "./ai-setting-routes";

/** The clinic's own AI settings. */
@Controller("ai-settings")
@RequirePermission("agent")
export class AiSettingsController extends AiSettingRoutes {
  @Get()
  settings(@Ctx() ctx: ClinicContext) {
    return aiSettingsPage(ctx.clinic.id);
  }

  /** In units, never in money: what a reply costs is between the platform and its provider. */
  @Get("usage")
  usage(@Ctx() ctx: ClinicContext) {
    return getClinicAiUsage(ctx.clinic.id);
  }
}
