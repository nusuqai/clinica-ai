import { Module } from "@nestjs/common";
import { CatalogController } from "./catalog.controller";
import { OffersController } from "./offers.controller";
import { PatientPackagesController } from "./patient-packages.controller";

@Module({ controllers: [CatalogController, OffersController, PatientPackagesController] })
export class CatalogModule {}
