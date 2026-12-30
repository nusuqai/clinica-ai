import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpException,
  NotFoundException,
  Post,
  Put,
  Query,
  Res,
} from "@nestjs/common";
import { Role } from "@prisma/client";
import type { Response } from "express";
import { z } from "zod";
import { can, type ClinicContext } from "@clinica/core/lib/auth-context";
import { DEV_TOOLS_ENABLED } from "@clinica/core/lib/dev-tools";
import { inboxNumberScope } from "@clinica/core/lib/inbox-scope";
import * as schemas from "@clinica/core/lib/validations/inbox";
import * as Admin from "@clinica/core/server/screens/admin";
import { clearAiContext } from "@clinica/core/server/services/agentMemory";
import {
  getConversationRouting,
  routeConversation,
} from "@clinica/core/server/services/agentRouting";
import * as Inbox from "@clinica/core/server/services/inbox";
import * as Writes from "@clinica/core/server/services/inboxWrites";
import * as Messages from "@clinica/core/server/services/messages";
import { ClinicMember, Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { redirectToMedia } from "../../core/http/media";
import { unwrap } from "../../core/http/result";
import { enabledSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

/** The inbox page. A link to a conversation that isn't well formed opens none. */
const inboxSchema = schemas.conversationFiltersSchema.extend({
  id: z.guid().optional().catch(undefined),
});

/**
 * The team's inbox: reading conversations, and the tools around them. Writing to the
 * patient is in replies.controller.ts. Members limited to some branches see only what
 * went through those branches' numbers, or was routed to them.
 */
@Controller("inbox")
@RequirePermission("messages")
export class InboxController {
  // ─── Reading ───────────────────────────────────────────────────────────────

  /** The whole page, with the conversation `id` open. */
  @Get()
  page(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(inboxSchema)) { id, ...filters }: z.infer<typeof inboxSchema>
  ) {
    return Admin.inboxPage(ctx, filters, id);
  }

  @Get("conversations")
  async conversations(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(schemas.conversationFiltersSchema))
    filters: z.infer<typeof schemas.conversationFiltersSchema>
  ) {
    const scope = await inboxNumberScope(ctx);
    return Messages.getConversations(ctx.clinic.id, filters, ctx.user.id, scope);
  }

  @Get("conversations/:id")
  async conversation(@Ctx() ctx: ClinicContext, @Id() id: string) {
    const scope = await inboxNumberScope(ctx);
    const found = await Messages.getConversationDetail(id, ctx.clinic.id, ctx.user.id, scope);
    if (!found) throw new NotFoundException(Messages.CONVERSATION_NOT_FOUND.error);
    return found;
  }

  /** The newest page of the thread, or the one before a message (`beforeId`,
   *  `beforeAt`); of one clinic number with `whatsappConfigId`. */
  @Get("conversations/:id/messages")
  async messages(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Query(new ZodPipe(schemas.messagePageSchema))
    { beforeId, beforeAt, whatsappConfigId }: z.infer<typeof schemas.messagePageSchema>
  ) {
    await this.mustSee(ctx, id);
    return Messages.getMessagePage(id, ctx.user.id, await inboxNumberScope(ctx), {
      before: beforeId && beforeAt ? { id: beforeId, createdAt: beforeAt } : null,
      whatsappConfigId,
    });
  }

  @Get("conversations/:id/notes")
  async notes(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await this.mustSee(ctx, id);
    return Inbox.listInternalNotes(id);
  }

  /** The caller has seen that it was assigned to them. */
  @Post("conversations/:id/acknowledge")
  @HttpCode(200)
  async acknowledge(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await this.mustSee(ctx, id);
    await Inbox.acknowledgeAssignment(id, ctx.user.id);
  }

  /** Its messages were seen: those this member can see, not another branch's. */
  @Post("conversations/:id/read")
  @HttpCode(200)
  async read(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await this.mustSee(ctx, id);
    await Messages.markConversationRead(id, await inboxNumberScope(ctx));
  }

  private async mustSee(ctx: ClinicContext, id: string) {
    if (await Messages.findInboxConversation(ctx, id)) return;
    throw new NotFoundException(Messages.CONVERSATION_NOT_FOUND.error);
  }

  /** Conversations with an open escalation. */
  @Get("escalated")
  async escalated(@Ctx() ctx: ClinicContext) {
    const scope = await inboxNumberScope(ctx);
    return Messages.getUnresolvedEscalationConversationIds(ctx.clinic.id, scope);
  }

  @Get("needs-me")
  async needsMe(@Ctx() ctx: ClinicContext) {
    const scope = await inboxNumberScope(ctx);
    return { count: await Messages.countNeedsMe(ctx.clinic.id, ctx.user.id, scope) };
  }

  /** A message's recording or attachment, through a short-lived link. The browser loads
   *  it directly. Doctors may too, without `messages`. */
  @Get("messages/:id/media")
  @ClinicMember()
  async media(@Ctx() ctx: ClinicContext, @Id() id: string, @Res() res: Response) {
    if (!can(ctx, "messages") && ctx.role !== Role.DOCTOR) {
      throw new ForbiddenException("غير مصرح");
    }
    const path = await Messages.messageMediaPath(ctx, id);
    if (!path) throw new NotFoundException("not_found");
    await redirectToMedia(res, path);
  }

  /** Brings an attachment that is still only on WhatsApp into our storage; the route above
   *  serves it from then on. 410: WhatsApp no longer has it. */
  @Post("messages/:id/media")
  @HttpCode(200)
  @ClinicMember()
  async downloadMedia(@Ctx() ctx: ClinicContext, @Id() id: string) {
    if (!can(ctx, "messages") && ctx.role !== Role.DOCTOR) {
      throw new ForbiddenException("غير مصرح");
    }
    const res = await Messages.downloadMessageMedia(ctx, id);
    if (res.ok) return { ok: true };
    const status = { not_found: 404, unavailable: 410, failed: 502 }[res.error];
    throw new HttpException(res.error, status);
  }

  // ─── Pins and labels: the member's own ─────────────────────────────────────

  @Put("conversations/:id/pin")
  async pin(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.pinSchema)) { pinned }: z.infer<typeof schemas.pinSchema>
  ) {
    unwrap(await Writes.setPinned(ctx, id, pinned));
  }

  @Get("labels")
  labels(@Ctx() ctx: ClinicContext) {
    return Inbox.listMyLabels(ctx.clinic.id, ctx.user.id);
  }

  @Post("labels")
  async createLabel(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(schemas.labelSchema)) body: schemas.LabelInput
  ) {
    return unwrap(await Writes.createLabel(ctx, body));
  }

  @Put("labels/:id")
  async updateLabel(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.labelSchema)) body: schemas.LabelInput
  ) {
    unwrap(await Writes.updateLabel(ctx, id, body));
  }

  @Delete("labels/:id")
  async deleteLabel(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Writes.deleteLabel(ctx, id));
  }

  @Put("conversations/:id/labels")
  async setLabels(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.labelIdsSchema))
    { labelIds }: z.infer<typeof schemas.labelIdsSchema>
  ) {
    unwrap(await Writes.setConversationLabels(ctx, id, labelIds));
  }

  // ─── Colleagues ────────────────────────────────────────────────────────────

  /** Whom a conversation can be assigned or escalated to. */
  @Get("teammates")
  teammates(@Ctx() ctx: ClinicContext) {
    return Inbox.listInboxTeammates(ctx.clinic.id);
  }

  @Put("conversations/:id/assignee")
  async assign(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.assigneeSchema))
    { assigneeId }: z.infer<typeof schemas.assigneeSchema>
  ) {
    unwrap(await Writes.assignConversation(ctx, id, assigneeId));
  }

  @Post("conversations/:id/alerts")
  async escalate(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.escalateSchema)) body: schemas.EscalateInput
  ) {
    unwrap(await Writes.escalateToColleague(ctx, id, body));
  }

  @Post("alerts/:id/resolve")
  async resolveAlert(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Writes.resolveStaffAlert(ctx, id));
  }

  // ─── Reminders ─────────────────────────────────────────────────────────────

  @Get("reminders")
  reminders(@Ctx() ctx: ClinicContext) {
    return Inbox.listMyOpenReminders(ctx.clinic.id, ctx.user.id);
  }

  @Post("conversations/:id/reminders")
  async createReminder(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.reminderSchema)) body: schemas.ReminderInput
  ) {
    unwrap(await Writes.createReminder(ctx, id, body));
  }

  @Post("reminders/:id/complete")
  async completeReminder(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Writes.completeReminder(ctx, id));
  }

  @Delete("reminders/:id")
  async deleteReminder(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Writes.deleteReminder(ctx, id));
  }

  // ─── Notes the patient never sees ──────────────────────────────────────────

  @Post("conversations/:id/notes")
  async addNote(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.internalNoteSchema))
    { content }: z.infer<typeof schemas.internalNoteSchema>
  ) {
    return unwrap(await Writes.addInternalNote(ctx, id, content));
  }

  @Delete("notes/:id")
  async deleteNote(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Writes.deleteInternalNote(ctx, id));
  }

  @Post("messages/:id/notes")
  async addMessageNote(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.messageNoteSchema)) body: schemas.MessageNoteInput
  ) {
    unwrap(await Writes.addMessageNote(ctx, id, body));
  }

  @Delete("message-notes/:id")
  async deleteMessageNote(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Writes.deleteMessageNote(ctx, id));
  }

  // ─── The AI in a conversation ──────────────────────────────────────────────

  @Post("escalations/:id/resolve")
  async resolveEscalation(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Writes.resolveEscalation(ctx, id));
  }

  @Post("conversations/:id/escalations/resolve")
  @HttpCode(200)
  async resolveEscalations(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Writes.resolveConversationEscalations(ctx, id));
  }

  /** Which branch's AI agent holds the chat, and where it can be moved. `enabled: false`
   *  in a clinic that doesn't route by branch. */
  @Get("conversations/:id/routing")
  async routing(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await this.mustSee(ctx, id);
    return getConversationRouting(ctx.clinic.id, id);
  }

  @Put("conversations/:id/routing")
  async setRouting(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.routeSchema)) { branchId }: z.infer<typeof schemas.routeSchema>
  ) {
    await this.mustSee(ctx, id);
    unwrap(await routeConversation(ctx.clinic.id, id, branchId));
  }

  /** For testing: the AI forgets this chat and starts over. The messages stay. */
  @Post("conversations/:id/clear-ai-context")
  @HttpCode(200)
  async clearAiContext(@Ctx() ctx: ClinicContext, @Id() id: string) {
    if (!DEV_TOOLS_ENABLED) throw new NotFoundException("غير متاح");
    await this.mustSee(ctx, id);
    await clearAiContext(ctx.clinic.id, id);
  }

  @Put("sessions/:id/ai")
  async setAi(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(enabledSchema)) { enabled }: z.infer<typeof enabledSchema>
  ) {
    unwrap(await Writes.setSessionAiEnabled(ctx, id, enabled));
  }
}
