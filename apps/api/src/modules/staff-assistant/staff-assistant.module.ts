import { Module } from "@nestjs/common";
import { AssistantChatsController } from "./chats.controller";
import { MyWhatsappController } from "./my-whatsapp.controller";
import { StaffAssistantSettingsController } from "./settings.controller";

/** The team's own assistant and alerts: docs/staff-assistant.md. */
@Module({
  controllers: [MyWhatsappController, AssistantChatsController, StaffAssistantSettingsController],
})
export class StaffAssistantModule {}
