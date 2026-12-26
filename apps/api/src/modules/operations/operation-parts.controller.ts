import { Body, Controller, Delete, Get, NotFoundException, Put, Res } from "@nestjs/common";
import type { Response } from "express";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { checklistDoneSchema } from "@clinica/core/lib/validations/operations";
import * as Operations from "@clinica/core/server/services/operations";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { redirectToMedia } from "../../core/http/media";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/** One checklist line, payment or file of a case. The services keep to the member's
 *  branches. */
@Controller()
@RequirePermission("operations")
export class OperationPartsController {
  @Put("operation-checklist/:id")
  async setDone(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(checklistDoneSchema)) { done }: z.infer<typeof checklistDoneSchema>
  ) {
    unwrap(
      await Operations.setChecklistItemDone(ctx.clinic.id, ctx.branchIds, ctx.user.id, id, done)
    );
  }

  @Delete("operation-checklist/:id")
  async removeItem(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Operations.removeChecklistItem(ctx.clinic.id, ctx.branchIds, ctx.user.id, id));
  }

  @Delete("operation-payments/:id")
  async removePayment(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Operations.removePayment(ctx.clinic.id, ctx.branchIds, ctx.user.id, id));
  }

  @Delete("operation-attachments/:id")
  async removeAttachment(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(
      await Operations.deleteOperationAttachment(ctx.clinic.id, ctx.branchIds, ctx.user.id, id)
    );
  }

  /** The file itself. The browser loads it directly. */
  @Get("operation-attachments/:id")
  async openAttachment(@Ctx() ctx: ClinicContext, @Id() id: string, @Res() res: Response) {
    const file = await Operations.getOperationAttachment(id, ctx.clinic.id, ctx.branchIds);
    if (!file) throw new NotFoundException("الملف غير موجود");
    await redirectToMedia(res, file.storagePath);
  }
}
