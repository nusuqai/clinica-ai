import { Body, Controller, Delete, Get, Param, Put } from "@nestjs/common";
import type { StaffEvent } from "@prisma/client";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as schemas from "@clinica/core/lib/validations/staff-assistant";
import * as Admin from "@clinica/core/server/screens/admin";
import { unlinkMemberWhatsapp } from "@clinica/core/server/services/staff/link";
import * as Settings from "@clinica/core/server/services/staff/settings";
import { ClinicMember, Ctx } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { mustFind, unwrap } from "../../core/http/result";
import { enabledSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

/** The team assistant's settings. Admins only: with a permission for it, staff could widen
 *  their own access or send alerts elsewhere. */
@Controller("team-assistant")
@ClinicMember("ADMIN")
export class StaffAssistantSettingsController {
  @Get("settings")
  settings(@Ctx() ctx: ClinicContext) {
    return Admin.assistantPage(ctx.clinic.id);
  }

  @Put("settings")
  async save(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(schemas.assistantSettingsSchema))
    body: z.infer<typeof schemas.assistantSettingsSchema>
  ) {
    await Settings.saveAssistantSettings(ctx.clinic.id, body);
  }

  /** Admins always have the assistant; this is for staff and doctors. */
  @Put("members/:id")
  async setMember(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(enabledSchema)) { enabled }: z.infer<typeof enabledSchema>
  ) {
    mustFind(
      await Settings.setMemberAssistantEnabled(ctx.clinic.id, id, enabled),
      "العضو غير موجود"
    );
  }

  @Delete("members/:id/whatsapp")
  async unlinkMember(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await unlinkMemberWhatsapp(ctx.clinic.id, id);
  }

  /** Who is told about an event. Members who can't receive it are left out. */
  @Put("alerts/:event/recipients")
  async setRecipients(
    @Ctx() ctx: ClinicContext,
    @Param("event", new ZodPipe(schemas.staffEventSchema)) event: StaffEvent,
    @Body(new ZodPipe(schemas.eventRecipientsSchema))
    { memberIds }: z.infer<typeof schemas.eventRecipientsSchema>
  ) {
    unwrap(await Settings.setEventRecipients(ctx.clinic.id, event, memberIds));
  }

  @Put("alert-template")
  async bindTemplate(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(schemas.alertTemplateSchema))
    body: z.infer<typeof schemas.alertTemplateSchema>
  ) {
    unwrap(await Settings.bindAlertTemplate(ctx.clinic.id, body));
  }

  @Delete("alert-template")
  async clearTemplate(@Ctx() ctx: ClinicContext) {
    await Settings.clearAlertTemplate(ctx.clinic.id);
  }
}
