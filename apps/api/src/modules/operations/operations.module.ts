import { Module } from "@nestjs/common";
import { OperationsController } from "./operations.controller";
import { OperationPartsController } from "./operation-parts.controller";

/** Operation cases, run by the clinic's team: docs/operations.md. */
@Module({ controllers: [OperationsController, OperationPartsController] })
export class OperationsModule {}
