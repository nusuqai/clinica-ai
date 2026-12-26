import { Module } from "@nestjs/common";
import { EvolutionWebhookController } from "./evolution.controller";
import { MetaWebhookController } from "./meta.controller";

@Module({ controllers: [MetaWebhookController, EvolutionWebhookController] })
export class WebhooksModule {}
