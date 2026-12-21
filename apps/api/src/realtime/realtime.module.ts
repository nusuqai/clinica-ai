import { Module } from "@nestjs/common";
import { ChangeListener } from "./change-listener";
import { RealtimeController } from "./realtime.controller";
import { RealtimeService } from "./realtime.service";

@Module({ controllers: [RealtimeController], providers: [ChangeListener, RealtimeService] })
export class RealtimeModule {}
