import { Global, Module } from "@nestjs/common";
import { ChangeListener } from "./change-listener";
import { RealtimeService } from "./realtime.service";

@Global()
@Module({ providers: [ChangeListener, RealtimeService], exports: [RealtimeService] })
export class RealtimeModule {}
