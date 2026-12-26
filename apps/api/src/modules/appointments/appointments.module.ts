import { Module } from "@nestjs/common";
import { AppointmentsController } from "./appointments.controller";
import { CompletionController } from "./completion.controller";
import { QueuesController } from "./queues.controller";

/** The clinic team's side of appointments: the board, booking for a patient, the queue,
 *  finishing a visit. */
@Module({ controllers: [AppointmentsController, CompletionController, QueuesController] })
export class AppointmentsModule {}
