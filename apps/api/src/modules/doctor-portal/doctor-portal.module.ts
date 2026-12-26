import { Module } from "@nestjs/common";
import { DoctorPortalController } from "./doctor-portal.controller";

/** A doctor's own dashboard: their appointments, patients, schedule and profile. */
@Module({ controllers: [DoctorPortalController] })
export class DoctorPortalModule {}
