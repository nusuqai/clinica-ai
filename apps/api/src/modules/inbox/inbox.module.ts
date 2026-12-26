import { Module } from "@nestjs/common";
import { InboxController } from "./inbox.controller";
import { RealtimeController } from "./realtime.controller";
import { RepliesController } from "./replies.controller";

@Module({ controllers: [InboxController, RepliesController, RealtimeController] })
export class InboxModule {}
