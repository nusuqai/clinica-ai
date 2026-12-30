import { Module } from "@nestjs/common";
import { CampaignsController } from "./campaigns.controller";
import { OptOutsController } from "./opt-outs.controller";

@Module({ controllers: [OptOutsController, CampaignsController] })
export class CampaignsModule {}
