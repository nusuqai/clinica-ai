import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AgentController } from "./agent.controller";
import { AiSettingsController } from "./ai-settings.controller";

/** The website chat, and how the clinic's AI answers. */
@Module({ imports: [AuthModule], controllers: [AgentController, AiSettingsController] })
export class AiAgentModule {}
