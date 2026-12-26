import { Controller } from "@nestjs/common";
import { RequirePermission } from "../auth/access.decorators";
import { AiSettingRoutes } from "./ai-setting-routes";

/** The clinic's own AI settings. */
@Controller("ai-settings")
@RequirePermission("agent")
export class AiSettingsController extends AiSettingRoutes {}
