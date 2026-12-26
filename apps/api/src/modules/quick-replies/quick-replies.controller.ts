import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  NotFoundException,
  Post,
  Put,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import type { z } from "zod";
import { can, type ClinicContext } from "@clinica/core/lib/auth-context";
import { getPatientMediaSignedUrl } from "@clinica/core/lib/storage";
import {
  quickReplySchema,
  quickReplyUploadSchema,
} from "@clinica/core/lib/validations/quick-replies";
import * as QuickReplies from "@clinica/core/server/services/quickReplies";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/** Saved replies: the inbox team uses them, `quick_replies` holders change them. */
@Controller("quick-replies")
@RequirePermission("quick_replies")
export class QuickRepliesController {
  @Get()
  @RequirePermission("messages")
  async list(@Ctx() ctx: ClinicContext) {
    return {
      items: await QuickReplies.listQuickReplies(ctx.clinic.id),
      canManage: can(ctx, "quick_replies"),
    };
  }

  /** The image itself, through a short-lived link. The browser loads it directly. */
  @Get(":id/media")
  @RequirePermission("messages")
  async media(@Ctx() ctx: ClinicContext, @Id() id: string, @Res() res: Response) {
    const path = await QuickReplies.quickReplyMediaPath(ctx.clinic.id, id);
    if (!path) throw new NotFoundException("not_found");
    const url = await getPatientMediaSignedUrl(path);
    if (!url) throw new HttpException("media_unavailable", 502);
    res.redirect(url);
  }

  @Post("uploads")
  createUpload(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(quickReplyUploadSchema)) body: z.infer<typeof quickReplyUploadSchema>
  ) {
    return QuickReplies.createQuickReplyUpload(ctx.clinic.id, body);
  }

  @Post()
  async create(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(quickReplySchema)) body: z.infer<typeof quickReplySchema>
  ) {
    return unwrap(await QuickReplies.createQuickReply(ctx.clinic.id, ctx.user.id, body));
  }

  @Put(":id")
  async update(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(quickReplySchema)) body: z.infer<typeof quickReplySchema>
  ) {
    unwrap(await QuickReplies.updateQuickReply(ctx.clinic.id, id, body));
  }

  @Delete(":id")
  async remove(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await QuickReplies.deleteQuickReply(ctx.clinic.id, id));
  }
}
