import { Body, Controller, Get, Post, Put } from "@nestjs/common";
import { Role } from "@prisma/client";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { recordFormSchema } from "@clinica/core/lib/validations/treatment";
import { authorizeAppointmentStaffWrite } from "@clinica/core/server/services/appointmentAccess";
import {
  authorizeRecordEdit,
  authorizeRecordRevisions,
} from "@clinica/core/server/services/treatmentAccess";
import * as Treatments from "@clinica/core/server/services/treatments";
import { ClinicMember, Ctx } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { allowed, unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/** Treatment records. A doctor writes their own visits'; a member with `medical_records`
 *  writes any in the clinic, on the doctor's behalf. Every edit keeps the version before. */
@Controller()
@ClinicMember("ADMIN", "STAFF", "DOCTOR")
export class RecordsController {
  /** What the record form opens with. `record` is null until one is written. */
  @Get("appointments/:id/record")
  async forVisit(@Ctx() ctx: ClinicContext, @Id() id: string) {
    allowed(await authorizeAppointmentStaffWrite(ctx, id));
    return { record: await Treatments.getRecordForAppointment(id, ctx.clinic.id) };
  }

  @Post("appointments/:id/record")
  async create(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(recordFormSchema)) body: z.infer<typeof recordFormSchema>
  ) {
    allowed(await authorizeAppointmentStaffWrite(ctx, id));
    return unwrap(
      await Treatments.createRecord({
        clinicId: ctx.clinic.id,
        appointmentId: id,
        authorId: ctx.user.id,
        forDoctor: ctx.role !== Role.DOCTOR,
        input: Treatments.recordInput(body),
      })
    );
  }

  @Put("medical-records/:id")
  async update(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(recordFormSchema)) body: z.infer<typeof recordFormSchema>
  ) {
    allowed(await authorizeRecordEdit(ctx, id));
    unwrap(
      await Treatments.updateRecord({
        recordId: id,
        clinicId: ctx.clinic.id,
        editorId: ctx.user.id,
        input: Treatments.recordInput(body),
      })
    );
  }

  /** The versions before each edit, oldest first: for anyone who may read the record. */
  @Get("medical-records/:id/revisions")
  @ClinicMember()
  async revisions(@Ctx() ctx: ClinicContext, @Id() id: string) {
    allowed(await authorizeRecordRevisions(ctx, id));
    return Treatments.listRecordRevisions(id, ctx.clinic.id);
  }
}
