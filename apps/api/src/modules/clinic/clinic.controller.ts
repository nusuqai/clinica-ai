import { Body, Controller, Delete, Get, Patch, Post, Put } from "@nestjs/common";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { clinicInfoInputSchema, specialtySchema } from "@clinica/core/lib/validations/admin";
import * as Admin from "@clinica/core/server/screens/admin";
import { updateClinicInfo } from "@clinica/core/server/services/clinicInfo";
import * as Specialties from "@clinica/core/server/services/specialties";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

@Controller()
@RequirePermission("clinic")
export class ClinicController {
  @Get("clinic")
  async info(@Ctx() ctx: ClinicContext) {
    return unwrap(await Admin.clinicInfoPage(ctx.clinic.id));
  }

  /** Name, description, phone numbers and social links. */
  @Put("clinic")
  async updateInfo(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(clinicInfoInputSchema)) body: z.infer<typeof clinicInfoInputSchema>
  ) {
    unwrap(await updateClinicInfo({ ...body, clinicId: ctx.clinic.id }));
  }

  @Get("specialties")
  specialties(@Ctx() ctx: ClinicContext) {
    return Admin.specialtiesPage(ctx.clinic.id);
  }

  @Post("specialties")
  async createSpecialty(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(specialtySchema)) body: z.infer<typeof specialtySchema>
  ) {
    return unwrap(await Specialties.createSpecialty(ctx.clinic.id, body.name));
  }

  @Patch("specialties/:id")
  async renameSpecialty(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(specialtySchema)) body: z.infer<typeof specialtySchema>
  ) {
    unwrap(await Specialties.renameSpecialty(ctx.clinic.id, id, body.name));
  }

  /** Its doctors stay, without a specialty. */
  @Delete("specialties/:id")
  async deleteSpecialty(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Specialties.deleteSpecialty(ctx.clinic.id, id));
  }
}
