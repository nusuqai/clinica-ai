import { Module, type MiddlewareConsumer, type NestModule } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { DatabaseModule } from "./database/database.module";
import { ErrorsFilter } from "./http/errors.filter";
import { requestLog } from "./http/request-log.middleware";
import { QueueModule } from "./queue/queue.module";
import { RealtimeModule } from "./realtime/realtime.module";

/** What every feature module builds on. Nothing in core/ imports from modules/. */
@Module({
  imports: [DatabaseModule, QueueModule, RealtimeModule],
  providers: [{ provide: APP_FILTER, useClass: ErrorsFilter }],
})
export class CoreModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(requestLog).forRoutes("{*path}");
  }
}
