import { Module } from "@nestjs/common";
import { DoctorsController } from "./doctors.controller";
import { SchedulesController } from "./schedules.controller";

/** The clinic's doctors and when they can be booked. */
@Module({ controllers: [DoctorsController, SchedulesController] })
export class DoctorsModule {}
