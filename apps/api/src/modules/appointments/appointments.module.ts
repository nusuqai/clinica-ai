import { Module } from "@nestjs/common";
import { AppointmentsController } from "./appointments.controller";
import { QueuesController } from "./queues.controller";

/** The clinic team's side of appointments: the board, booking for a patient, the queue. */
@Module({ controllers: [AppointmentsController, QueuesController] })
export class AppointmentsModule {}
