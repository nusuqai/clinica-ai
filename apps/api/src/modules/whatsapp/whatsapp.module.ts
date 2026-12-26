import { Module } from "@nestjs/common";
import { NumbersController } from "./numbers.controller";
import { TemplatesController } from "./templates.controller";

/** Setting up WhatsApp for a clinic. Its messages come in through modules/webhooks. */
@Module({ controllers: [NumbersController, TemplatesController] })
export class WhatsappModule {}
