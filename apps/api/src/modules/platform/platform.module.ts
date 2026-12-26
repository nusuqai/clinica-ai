import { Module } from "@nestjs/common";
import {
  ClinicAgentsController,
  ClinicKnowledgeController,
  ClinicUnitsController,
  PlatformAiSettingsController,
} from "./clinic-ai.controller";
import { ClinicHealthFormController } from "./clinic-health-form.controller";
import { ClinicRequestsController } from "./clinic-requests.controller";
import {
  OfficialWhatsappController,
  PlatformNumbersController,
} from "./clinic-whatsapp.controller";
import { OverviewController } from "./overview.controller";
import { ClinicsController } from "./clinics.controller";

/** The platform console: every route names its clinic in the path. */
@Module({
  controllers: [
    ClinicRequestsController,
    ClinicsController,
    OverviewController,
    PlatformAiSettingsController,
    ClinicUnitsController,
    ClinicAgentsController,
    ClinicKnowledgeController,
    ClinicHealthFormController,
    PlatformNumbersController,
    OfficialWhatsappController,
  ],
})
export class PlatformModule {}
