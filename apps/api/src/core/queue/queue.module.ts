import { Global, Module } from "@nestjs/common";
import { QueuesService } from "./queues.service";

/** Adding jobs, from any module. Running them is modules/jobs. */
@Global()
@Module({ providers: [QueuesService], exports: [QueuesService] })
export class QueueModule {}
