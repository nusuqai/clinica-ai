import { Module } from "@nestjs/common";
import { MyWhatsappController } from "./my-whatsapp.controller";
import { StaffAssistantSettingsController } from "./settings.controller";

/** The team's own assistant and alerts: docs/staff-assistant.md. */
@Module({ controllers: [MyWhatsappController, StaffAssistantSettingsController] })
export class StaffAssistantModule {}
