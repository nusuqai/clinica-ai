import { Module } from "@nestjs/common";
import { PatientPortalController } from "./patient-portal.controller";

@Module({ controllers: [PatientPortalController] })
export class PatientPortalModule {}
