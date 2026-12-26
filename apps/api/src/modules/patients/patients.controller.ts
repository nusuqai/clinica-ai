import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
  UnprocessableEntityException,
} from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import {
  newPatientSchema,
  patientEmailSchema,
  patientProfileSchema,
} from "@clinica/core/lib/validations/admin";
import { createClinicPatient } from "@clinica/core/server/services/patients";
import * as Users from "@clinica/core/server/services/users";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

const searchSchema = z.object({ query: z.string("بيانات غير صالحة").max(200) });

/** The clinic's patients, as its team manages them. The services refuse team accounts, so
 *  `patients` never becomes a way to change a colleague's login. */
@Controller("patients")
@RequirePermission("patients")
export class PatientsController {
  /** The patient picker of a booking or a new operation. */
  @Get("search")
  @RequirePermission("appointments", "operations")
  search(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(searchSchema)) { query }: z.infer<typeof searchSchema>
  ) {
    return Users.searchPatients(ctx.clinic.id, query);
  }

  /** By name and phone; an email also lets them sign in to the website. */
  @Post()
  async create(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(newPatientSchema)) body: z.infer<typeof newPatientSchema>
  ) {
    const res = await createClinicPatient({ clinicId: ctx.clinic.id, ...body });
    if (!res.ok) {
      const { error, existingPatientId } = res;
      throw new UnprocessableEntityException({
        message: error,
        ...(existingPatientId && { details: { existingPatientId } }),
      });
    }
    return {
      patientId: res.profileId,
      linked: !res.created,
      invited: res.invited,
      emailError: res.emailError,
    };
  }

  @Put(":id")
  async update(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(patientProfileSchema)) body: z.infer<typeof patientProfileSchema>
  ) {
    unwrap(await Users.updatePatientProfile(id, ctx.clinic.id, body));
  }

  /** Answers whether they were sent a link to set a password (`invited`), rather than one
   *  to confirm the new address. */
  @Put(":id/email")
  async changeEmail(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(patientEmailSchema)) body: z.infer<typeof patientEmailSchema>
  ) {
    return unwrap(await Users.changePatientEmail(id, ctx.clinic.id, body.email));
  }
}
