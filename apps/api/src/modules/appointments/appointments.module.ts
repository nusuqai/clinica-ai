import { Module } from "@nestjs/common";
import { AppointmentsController } from "./appointments.controller";
import { BookingOptionsController } from "./booking-options.controller";
import { CompletionController } from "./completion.controller";
import { QueuesController } from "./queues.controller";

/** The clinic team's side of appointments: the board, booking for a patient, the queue,
 *  finishing a visit. And what can be booked, which patients ask too. */
@Module({
  controllers: [
    BookingOptionsController,
    AppointmentsController,
    CompletionController,
    QueuesController,
  ],
})
export class AppointmentsModule {}
