import { Logger, Module, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { purgeExpiredAuth } from "@clinica/core/server/services/auth";
import { AccessGuard } from "./access.guard";
import { AuthController } from "./auth.controller";
import { CookieSessionService, SessionService } from "./session.service";

const PURGE_EVERY_MS = 60 * 60_000;

@Module({
  controllers: [AuthController],
  providers: [
    { provide: SessionService, useClass: CookieSessionService },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
  exports: [SessionService],
})
export class AuthModule implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger("Auth");
  private timer?: NodeJS.Timeout;

  onModuleInit() {
    this.timer = setInterval(() => {
      purgeExpiredAuth().catch((e) => this.logger.error(e instanceof Error ? e.stack : e));
    }, PURGE_EVERY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }
}
