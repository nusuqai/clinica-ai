import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AccessGuard } from "./access.guard";
import { SessionService, SupabaseSessionService } from "./session.service";

@Module({
  providers: [
    { provide: SessionService, useClass: SupabaseSessionService },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
  exports: [SessionService],
})
export class AuthModule {}
