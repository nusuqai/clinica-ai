import { Body, Controller, Logger, Post } from "@nestjs/common";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as schemas from "@clinica/core/lib/validations/inbox";
import * as Replies from "@clinica/core/server/services/staffReplies";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";
import { QueuesService } from "../../core/queue/queues.service";

/** What the team writes to a patient. A reply that was saved but that WhatsApp refused
 *  is a success with `whatsappSendFailed`; `retry` sends it again. */
@Controller("inbox")
@RequirePermission("messages")
export class RepliesController {
  private readonly logger = new Logger("Inbox");

  constructor(private readonly queues: QueuesService) {}

  @Post("conversations/:id/messages")
  async text(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.textReplySchema)) body: schemas.TextReplyInput
  ) {
    return unwrap(await Replies.sendText(ctx, id, body));
  }

  /** Where the browser uploads a file to before `media` or `voice`. */
  @Post("conversations/:id/uploads")
  async upload(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.staffUploadSchema)) body: schemas.StaffUploadInput
  ) {
    return unwrap(await Replies.createStaffUpload(ctx, id, body));
  }

  @Post("conversations/:id/media")
  async media(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.mediaReplySchema)) body: schemas.MediaReplyInput
  ) {
    return unwrap(await Replies.sendMedia(ctx, id, body));
  }

  @Post("conversations/:id/voice")
  async voice(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.voiceReplySchema)) body: schemas.VoiceReplyInput
  ) {
    const sent = unwrap(await Replies.sendVoice(ctx, id, body));
    // It has been sent, so this may not fail the request; the hourly sweep finds it.
    await this.queues
      .addTranscripts([sent.messageId])
      .catch((e: Error) => this.logger.warn(`transcript left to the sweep: ${e.message}`));
    return sent;
  }

  @Post("conversations/:id/quick-reply")
  async quickReply(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.sendQuickReplySchema)) body: schemas.SendQuickReplyInput
  ) {
    return unwrap(await Replies.sendQuickReply(ctx, id, body));
  }

  @Post("conversations/:id/template")
  async template(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.sendTemplateSchema)) body: schemas.SendTemplateInput
  ) {
    return unwrap(await Replies.sendTemplate(ctx, id, body));
  }

  @Post("messages/:id/retry")
  async retry(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Replies.retryDelivery(ctx, id));
  }
}
