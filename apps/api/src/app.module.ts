import { Module, type MiddlewareConsumer, type NestModule } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { AgentController } from "./agent/agent.controller";
import { AiSettingsController } from "./ai-settings/ai-settings.controller";
import { AuthModule } from "./auth/auth.module";
import { CatalogController } from "./catalog/catalog.controller";
import { OffersController } from "./catalog/offers.controller";
import { PatientPackagesController } from "./catalog/patient-packages.controller";
import { ErrorsFilter } from "./common/errors.filter";
import { requestLog } from "./common/request-log.middleware";
import { HealthController } from "./health/health.controller";
import { InboxController } from "./inbox/inbox.controller";
import { RepliesController } from "./inbox/replies.controller";
import { JobsModule } from "./jobs/jobs.module";
import { MeController } from "./me/me.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { QuickRepliesController } from "./quick-replies/quick-replies.controller";
import { RealtimeModule } from "./realtime/realtime.module";
import { TeamController } from "./team/team.controller";
import { WebhooksModule } from "./webhooks/webhooks.module";

@Module({
  imports: [PrismaModule, AuthModule, RealtimeModule, JobsModule, WebhooksModule],
  controllers: [
    HealthController,
    MeController,
    AgentController,
    AiSettingsController,
    CatalogController,
    InboxController,
    RepliesController,
    OffersController,
    PatientPackagesController,
    QuickRepliesController,
    TeamController,
  ],
  providers: [{ provide: APP_FILTER, useClass: ErrorsFilter }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(requestLog).forRoutes("{*path}");
  }
}
