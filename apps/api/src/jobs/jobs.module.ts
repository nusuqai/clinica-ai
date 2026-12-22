import { Module } from "@nestjs/common";
import { ProcessorsService } from "./processors.service";
import { QueuesService } from "./queues.service";
import { WorkersService } from "./workers.service";

@Module({
  providers: [QueuesService, ProcessorsService, WorkersService],
  exports: [QueuesService],
})
export class JobsModule {}
