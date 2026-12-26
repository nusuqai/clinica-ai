import { Module } from "@nestjs/common";
import { ProcessorsService } from "./processors.service";
import { WorkersService } from "./workers.service";

/** Runs the queued jobs. Adding them is core/queue. */
@Module({ providers: [ProcessorsService, WorkersService] })
export class JobsModule {}
