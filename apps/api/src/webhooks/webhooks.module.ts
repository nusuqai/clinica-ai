import { Module } from "@nestjs/common";
import { JobsModule } from "../jobs/jobs.module";
import { EvolutionWebhookController } from "./evolution.controller";
import { MetaWebhookController } from "./meta.controller";

@Module({
  imports: [JobsModule],
  controllers: [MetaWebhookController, EvolutionWebhookController],
})
export class WebhooksModule {}
