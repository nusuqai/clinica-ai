import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Request, Response } from "express";
import { z } from "zod";
import type { AgentMessageMetadata } from "@clinica/core/agent/types";
import type { ClinicContext, ClinicSummary, CurrentUser } from "@clinica/core/lib/auth-context";
import * as Web from "@clinica/core/server/services/channels/web";
import * as Chat from "@clinica/core/server/services/webChat";
import { ClinicMember, Ctx, Public, SignedIn, User } from "../auth/access.decorators";
import { hostClinic } from "../../core/http/request";
import { Id } from "../../core/http/id.param";
import { redirectToMedia } from "../../core/http/media";
import { SessionService } from "../auth/session.service";
import { ZodPipe } from "../../core/http/zod.pipe";
import { PrismaService } from "../../core/database/prisma.service";

/** The browser remembers a guest's conversation. An id that isn't one starts afresh. */
const conversationId = z.guid().nullish().catch(null);

const messageSchema = z.object({
  message: z
    .string("الرسالة فارغة")
    .trim()
    .min(1, "الرسالة فارغة")
    .max(10_000, "الرسالة طويلة جدًا"),
  conversationId,
});
const voiceSchema = z.object({ conversationId }).catch({ conversationId: null });

const VoiceUpload = () =>
  UseInterceptors(FileInterceptor("audio", { limits: { fileSize: 25 * 1024 * 1024, files: 1 } }));

interface Upload {
  buffer: Buffer;
  mimetype: string;
}

/**
 * The website chat. Answers with the whole reply as JSON, which can take a minute;
 * WhatsApp conversations are answered by the jobs instead.
 */
@Controller("agent")
export class AgentController {
  constructor(
    private readonly sessions: SessionService,
    private readonly prisma: PrismaService
  ) {}

  /** Open to visitors: they get general information about the clinic only. */
  @Post("chat")
  @Public()
  @HttpCode(200)
  async chat(
    @Body(new ZodPipe(messageSchema)) body: z.infer<typeof messageSchema>,
    @Req() req: Request
  ) {
    const { member, clinic } = await this.speaker(req);
    return member
      ? Web.webAgentReply(member.id, body.message)
      : Web.guestWebAgentReply(clinic, body.conversationId ?? null, body.message);
  }

  @Post("voice")
  @Public()
  @VoiceUpload()
  @HttpCode(200)
  async voice(
    @UploadedFile() file: Upload | undefined,
    @Body(new ZodPipe(voiceSchema)) body: z.infer<typeof voiceSchema>,
    @Req() req: Request
  ) {
    const { member, clinic } = await this.speaker(req);
    const audio = recording(file);
    return member
      ? Web.webVoiceReply(member.id, audio)
      : Web.guestWebVoiceReply(clinic, body.conversationId ?? null, audio);
  }

  /** The team assistant. Whether it is switched on for them is the agent's own check. */
  @Post("staff/chat")
  @ClinicMember("ADMIN", "STAFF", "DOCTOR")
  @HttpCode(200)
  staffChat(
    @Body(new ZodPipe(messageSchema)) body: z.infer<typeof messageSchema>,
    @Ctx() ctx: ClinicContext
  ) {
    return Web.staffWebReply(teamClinic(ctx), ctx.user.id, body.message);
  }

  @Post("staff/voice")
  @ClinicMember("ADMIN", "STAFF", "DOCTOR")
  @VoiceUpload()
  @HttpCode(200)
  staffVoice(@UploadedFile() file: Upload | undefined, @Ctx() ctx: ClinicContext) {
    return Web.staffWebVoiceReply(teamClinic(ctx), ctx.user.id, recording(file));
  }

  // ─── What was said before ───────────────────────────────────────────────────

  @Get("messages")
  @ClinicMember("PATIENT")
  messages(@Ctx() ctx: ClinicContext) {
    return Chat.patientChat(ctx.clinic.id, ctx.user.id);
  }

  @Get("staff/messages")
  @ClinicMember("ADMIN", "STAFF", "DOCTOR")
  staffMessages(@Ctx() ctx: ClinicContext) {
    return Chat.staffChat(teamClinic(ctx).id, ctx.user.id);
  }

  /** A visitor's, by the id their browser keeps. */
  @Get("guest/:id/messages")
  @Public()
  async guestMessages(@Req() req: Request, @Id() id: string) {
    const clinic = await hostClinic(req);
    const chat = clinic && (await Chat.guestChat(clinic.id, id));
    if (!chat) throw new NotFoundException("المحادثة غير موجودة");
    return chat;
  }

  /** Plays a recording from the caller's own conversation, through a short-lived link. */
  @Get("media/:messageId")
  @SignedIn()
  async media(@Param("messageId") id: string, @User() user: CurrentUser, @Res() res: Response) {
    const message = z.guid().safeParse(id).success
      ? await this.prisma.client.message.findFirst({
          where: { id, conversation: { userId: user.id } },
          select: { metadata: true },
        })
      : null;
    const meta = message?.metadata as AgentMessageMetadata | null | undefined;
    const path = meta?.voice?.storagePath ?? meta?.media?.storagePath;
    if (!path) throw new NotFoundException("not_found");
    await redirectToMedia(res, path);
  }

  /** A member of the clinic, or a guest of the host's clinic. A platform admin has no
   *  account in any clinic, so they try the chat as a guest would. */
  private async speaker(
    req: Request
  ): Promise<{ member: CurrentUser; clinic: null } | { member: null; clinic: ClinicSummary }> {
    const user = await this.sessions.verify(req);
    if (user && !user.profile.isPlatformAdmin) return { member: user, clinic: null };
    const clinic = await hostClinic(req);
    if (!clinic) throw new UnauthorizedException("يجب تسجيل الدخول أولاً");
    return { member: null, clinic };
  }
}

function recording(file: Upload | undefined) {
  if (!file?.buffer.length) throw new BadRequestException("التسجيل فارغ");
  return { bytes: file.buffer, mimeType: file.mimetype || "audio/webm" };
}

/** A platform admin visiting the clinic isn't one of its team. */
function teamClinic(ctx: ClinicContext) {
  if (ctx.viaPlatformAdmin) throw new ForbiddenException("غير مصرح");
  return { id: ctx.clinic.id, slug: ctx.clinic.slug };
}
