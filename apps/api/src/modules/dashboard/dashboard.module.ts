import { Module } from "@nestjs/common";
import { DashboardController } from "./dashboard.controller";

/** The clinic dashboard's frame, its home page and the reports. */
@Module({ controllers: [DashboardController] })
export class DashboardModule {}
