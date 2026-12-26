import { Body, Controller, Delete, Get, Param, Put } from "@nestjs/common";
import type { AppointmentTemplatePurpose } from "@prisma/client";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as schemas from "@clinica/core/lib/validations/whatsapp";
import { automationPage } from "@clinica/core/server/screens/admin";
import * as Templates from "@clinica/core/server/services/appointmentTemplates";
import { clinicMessageTemplates } from "@clinica/core/server/services/officialWhatsapp";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

const Purpose = () => Param("purpose", new ZodPipe(schemas.templatePurposeSchema));

/** The clinic's Meta templates, and the messages it sends by itself around a visit. */
@Controller("whatsapp")
@RequirePermission("whatsapp")
export class TemplatesController {
  /** 404 when the clinic has no official number. The inbox sends these too. */
  @Get("templates")
  @RequirePermission("messages", "whatsapp")
  async templates(@Ctx() ctx: ClinicContext) {
    return unwrap(await clinicMessageTemplates(ctx.clinic.id));
  }

  /** Which kind of number sends the automatic messages. */
  @Get("automation")
  automation(@Ctx() ctx: ClinicContext) {
    return automationPage(ctx.clinic.id);
  }

  @Get("reminders")
  reminders(@Ctx() ctx: ClinicContext) {
    return Templates.appointmentTemplateBindings(ctx.clinic.id);
  }

  /** On an official number: one of its approved templates. */
  @Put("reminders/:purpose/template")
  async bindTemplate(
    @Ctx() ctx: ClinicContext,
    @Purpose() purpose: AppointmentTemplatePurpose,
    @Body(new ZodPipe(schemas.templateBindingSchema))
    body: z.infer<typeof schemas.templateBindingSchema>
  ) {
    unwrap(await Templates.bindTemplate(ctx.clinic.id, purpose, body));
  }

  /** On WhatsApp Web: the clinic's own text. */
  @Put("reminders/:purpose/text")
  async saveText(
    @Ctx() ctx: ClinicContext,
    @Purpose() purpose: AppointmentTemplatePurpose,
    @Body(new ZodPipe(schemas.customTemplateSchema))
    body: z.infer<typeof schemas.customTemplateSchema>
  ) {
    unwrap(await Templates.saveCustomTemplate(ctx.clinic.id, purpose, body));
  }

  @Delete("reminders/:purpose")
  async remove(@Ctx() ctx: ClinicContext, @Purpose() purpose: AppointmentTemplatePurpose) {
    await Templates.removeAppointmentTemplate(ctx.clinic.id, purpose);
  }
}
