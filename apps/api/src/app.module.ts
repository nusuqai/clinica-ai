import { Module, type MiddlewareConsumer, type NestModule } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { AgentController } from "./agent/agent.controller";
import { AuthModule } from "./auth/auth.module";
import { ErrorsFilter } from "./common/errors.filter";
import { requestLog } from "./common/request-log.middleware";
import { HealthController } from "./health/health.controller";
import { JobsModule } from "./jobs/jobs.module";
import { MeController } from "./me/me.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { RealtimeModule } from "./realtime/realtime.module";
import { WebhooksModule } from "./webhooks/webhooks.module";

@Module({
  imports: [PrismaModule, AuthModule, RealtimeModule, JobsModule, WebhooksModule],
  controllers: [HealthController, MeController, AgentController],
  providers: [{ provide: APP_FILTER, useClass: ErrorsFilter }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(requestLog).forRoutes("{*path}");
  }
}
