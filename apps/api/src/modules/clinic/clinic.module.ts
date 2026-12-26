import { Module } from "@nestjs/common";
import { BranchesController } from "./branches.controller";
import { ClinicController } from "./clinic.controller";

/** The clinic itself: its details, branches and specialties. */
@Module({ controllers: [ClinicController, BranchesController] })
export class ClinicModule {}
