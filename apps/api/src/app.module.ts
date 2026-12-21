import { Module, type MiddlewareConsumer, type NestModule } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { AuthModule } from "./auth/auth.module";
import { ErrorsFilter } from "./common/errors.filter";
import { requestLog } from "./common/request-log.middleware";
import { HealthController } from "./health/health.controller";
import { MeController } from "./me/me.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { RealtimeModule } from "./realtime/realtime.module";

@Module({
  imports: [PrismaModule, AuthModule, RealtimeModule],
  controllers: [HealthController, MeController],
  providers: [{ provide: APP_FILTER, useClass: ErrorsFilter }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(requestLog).forRoutes("{*path}");
  }
}
