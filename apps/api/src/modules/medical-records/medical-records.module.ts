import { Module } from "@nestjs/common";
import { AttachmentsController } from "./attachments.controller";
import { RecordsController } from "./records.controller";

/** The clinical side of a visit: its treatment record and its files. */
@Module({ controllers: [RecordsController, AttachmentsController] })
export class MedicalRecordsModule {}
