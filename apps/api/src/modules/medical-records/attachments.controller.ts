import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Patch,
  Post,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as schemas from "@clinica/core/lib/validations/attachments";
import {
  authorizeAppointmentStaffWrite,
  authorizeAppointmentView,
} from "@clinica/core/server/services/appointmentAccess";
import * as Attachments from "@clinica/core/server/services/attachments";
import { ClinicMember, Ctx } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { redirectToMedia } from "../../core/http/media";
import { allowed, unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/** A visit's files. Changed by whoever may write its record; the patient may open them. */
@Controller()
@ClinicMember("ADMIN", "STAFF", "DOCTOR")
export class AttachmentsController {
  /** A slot to upload one file to, straight from the browser. */
  @Post("appointments/:id/attachments/upload")
  @HttpCode(200)
  async startUpload(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.newFileSchema)) body: z.infer<typeof schemas.newFileSchema>
  ) {
    allowed(await authorizeAppointmentStaffWrite(ctx, id));
    return unwrap(await Attachments.startUpload(owner(ctx, id), body));
  }

  /** Records the file once it is uploaded. */
  @Post("appointments/:id/attachments")
  async create(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.uploadedFileSchema)) body: z.infer<typeof schemas.uploadedFileSchema>
  ) {
    allowed(await authorizeAppointmentStaffWrite(ctx, id));
    const file = unwrap(await Attachments.finishUpload(owner(ctx, id), body));
    return Attachments.createAttachment({
      ...file,
      clinicId: ctx.clinic.id,
      appointmentId: id,
      uploadedById: ctx.user.id,
    });
  }

  @Patch("attachments/:id")
  async rename(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.fileNameSchema)) body: z.infer<typeof schemas.fileNameSchema>
  ) {
    const file = await mustFindFile(ctx, id);
    allowed(await authorizeAppointmentStaffWrite(ctx, file.appointmentId));
    unwrap(await Attachments.renameAttachment(file, body.fileName));
  }

  @Delete("attachments/:id")
  async remove(@Ctx() ctx: ClinicContext, @Id() id: string) {
    const file = await mustFindFile(ctx, id);
    allowed(await authorizeAppointmentStaffWrite(ctx, file.appointmentId));
    await Attachments.deleteAttachment(file);
  }

  /** The file itself. The browser loads it directly, for images and downloads. */
  @Get("attachments/:id")
  @ClinicMember()
  async open(@Ctx() ctx: ClinicContext, @Id() id: string, @Res() res: Response) {
    const file = await mustFindFile(ctx, id);
    const access = allowed(await authorizeAppointmentView(ctx, file.appointmentId));
    if (!access.canViewRecords) throw new ForbiddenException("غير مصرح");
    await redirectToMedia(res, file.storagePath);
  }
}

const owner = (ctx: ClinicContext, id: string) =>
  ({ clinicId: ctx.clinic.id, kind: "appointments", id }) as const;

async function mustFindFile(ctx: ClinicContext, id: string) {
  const file = await Attachments.getAttachment(id, ctx.clinic.id);
  if (!file) throw new NotFoundException("المرفق غير موجود");
  return file;
}
