import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AccessGuard } from "./access.guard";
import { AuthController } from "./auth.controller";
import { CookieSessionService, SessionService } from "./session.service";

@Module({
  controllers: [AuthController],
  providers: [
    { provide: SessionService, useClass: CookieSessionService },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
  exports: [SessionService],
})
export class AuthModule {}
