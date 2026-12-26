import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AgentController } from "./agent.controller";
import { AiSettingsController } from "./ai-settings.controller";
import { KnowledgeController } from "./knowledge.controller";

/** The website chat, and how the clinic's AI answers. */
@Module({
  imports: [AuthModule],
  controllers: [AgentController, AiSettingsController, KnowledgeController],
})
export class AiAgentModule {}
