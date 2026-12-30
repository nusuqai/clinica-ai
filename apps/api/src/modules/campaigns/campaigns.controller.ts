import { Body, Controller, Get, HttpCode, Post, Query } from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as schemas from "@clinica/core/lib/validations/campaigns";
import * as Screens from "@clinica/core/server/screens/campaigns";
import { listCampaignRecipients } from "@clinica/core/server/services/campaigns/campaigns";
import * as Campaigns from "@clinica/core/server/services/campaigns/manage";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

const controlSchema = z.object({
  action: z.enum(Campaigns.CAMPAIGN_CONTROLS, "بيانات غير صالحة"),
});

/** Bulk WhatsApp messages. The sending itself is a job: see docs/jobs.md. */
@Controller("campaigns")
@RequirePermission("campaigns")
export class CampaignsController {
  @Get()
  list(@Ctx() ctx: ClinicContext) {
    return Screens.campaignsPage(ctx.clinic.id);
  }

  /** Everything a new campaign is made from, contacts included. */
  @Get("new")
  form(@Ctx() ctx: ClinicContext) {
    return Screens.newCampaignPage(ctx.clinic.id);
  }

  /** The approved templates of the official number, from Meta. */
  @Get("templates")
  async templates(@Ctx() ctx: ClinicContext) {
    return unwrap(await Campaigns.campaignTemplates(ctx.clinic.id));
  }

  /** Where the browser uploads the campaign's file to, before creating it. */
  @Post("uploads")
  async upload(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(schemas.campaignMediaSchema))
    body: z.infer<typeof schemas.campaignMediaSchema>
  ) {
    return unwrap(await Campaigns.createCampaignUpload(ctx.clinic.id, body));
  }

  /** Who would get it and what it costs. Sends nothing. */
  @Post("preview")
  @HttpCode(200)
  preview(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(schemas.campaignDraftSchema)) body: schemas.CampaignDraftInput
  ) {
    return Campaigns.previewDraft(ctx.clinic.id, body);
  }

  /** Starts sending at once, unless it is scheduled. */
  @Post()
  async create(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(schemas.campaignDraftSchema)) body: schemas.CampaignDraftInput
  ) {
    return unwrap(await Campaigns.createFromDraft(ctx.clinic.id, ctx.user.id, body));
  }

  @Get(":id")
  async detail(@Ctx() ctx: ClinicContext, @Id() id: string) {
    return unwrap(await Screens.campaignPage(ctx.clinic.id, id));
  }

  @Get(":id/recipients")
  async recipients(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Query(new ZodPipe(schemas.recipientFiltersSchema)) filters: schemas.RecipientFilters
  ) {
    return listCampaignRecipients(ctx.clinic.id, id, filters);
  }

  @Post(":id/control")
  @HttpCode(200)
  async control(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(controlSchema)) { action }: z.infer<typeof controlSchema>
  ) {
    unwrap(await Campaigns.controlCampaign(ctx.clinic.id, id, action));
  }

  @Post(":id/numbers/:configId/resume")
  @HttpCode(200)
  async resumeNumber(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Id("configId") configId: string
  ) {
    unwrap(await Campaigns.resumeCampaignNumber(ctx.clinic.id, id, configId));
  }

  /** Gives those still waiting on this number to another one. */
  @Post(":id/numbers/:configId/move")
  @HttpCode(200)
  async moveRecipients(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Id("configId") configId: string,
    @Body(new ZodPipe(schemas.moveRecipientsSchema))
    { toConfigId }: z.infer<typeof schemas.moveRecipientsSchema>
  ) {
    return unwrap(await Campaigns.moveCampaignRecipients(ctx.clinic.id, id, configId, toConfigId));
  }
}
