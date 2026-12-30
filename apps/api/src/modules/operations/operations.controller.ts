import { Body, Controller, Get, HttpCode, Patch, Post, Put, Query } from "@nestjs/common";
import { OperationStatus } from "@prisma/client";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { newFileSchema, uploadedFileSchema } from "@clinica/core/lib/validations/attachments";
import * as schemas from "@clinica/core/lib/validations/operations";
import * as Admin from "@clinica/core/server/screens/admin";
import { finishUpload, startUpload } from "@clinica/core/server/services/attachments";
import * as Operations from "@clinica/core/server/services/operations";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { mustFind, unwrap } from "../../core/http/result";
import { branchSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

/** A tab that doesn't exist is the open cases. */
const listSchema = z.object({
  tab: z.union([z.enum(["open", "all"]), z.enum(OperationStatus)]).catch("open"),
  query: z.string("بيانات غير صالحة").optional(),
  ...branchSchema.shape,
});

/** Members limited to some branches reach the cases in them, and those at an outside
 *  hospital. */
@Controller("operations")
@RequirePermission("operations")
export class OperationsController {
  @Get()
  list(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(listSchema)) { tab, query, branch }: z.infer<typeof listSchema>
  ) {
    return Admin.operationsPage(ctx, tab, query, branch);
  }

  @Get(":id")
  async detail(@Ctx() ctx: ClinicContext, @Id() id: string) {
    return unwrap(await Admin.operationPage(ctx, id));
  }

  @Post()
  async create(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(schemas.newOperationSchema)) body: z.infer<typeof schemas.newOperationSchema>
  ) {
    // Whoever opens the case is in charge of it, unless they picked someone. A platform
    // admin isn't on the clinic's team.
    const coordinatorId = body.coordinatorId ?? (ctx.viaPlatformAdmin ? null : ctx.user.id);
    return unwrap(
      await Operations.createOperation(ctx.clinic.id, ctx.branchIds, ctx.user.id, {
        ...body,
        coordinatorId,
      })
    );
  }

  /** Answers what it now clashes with in the surgeon's day, if anything. */
  @Patch(":id")
  async update(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.operationPatchSchema))
    body: z.infer<typeof schemas.operationPatchSchema>
  ) {
    await mustReachOperation(ctx, id);
    return unwrap(
      await Operations.updateOperation(ctx.clinic.id, ctx.branchIds, ctx.user.id, id, body)
    );
  }

  @Put(":id/status")
  async setStatus(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.operationStatusSchema))
    { status, reason }: z.infer<typeof schemas.operationStatusSchema>
  ) {
    await mustReachOperation(ctx, id);
    unwrap(
      await Operations.setOperationStatus(
        ctx.clinic.id,
        ctx.branchIds,
        ctx.user.id,
        id,
        status,
        reason
      )
    );
  }

  // ─── Schedule ───────────────────────────────────────────────────────────────

  /** What a time would clash with, before it is saved. */
  @Get(":id/schedule-conflicts")
  async conflicts(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Query(new ZodPipe(schemas.operationTimeQuerySchema))
    query: z.infer<typeof schemas.operationTimeQuerySchema>
  ) {
    await mustReachOperation(ctx, id);
    return unwrap(await Operations.previewSchedule(ctx.clinic.id, ctx.branchIds, id, query));
  }

  /** Clashes are answered, not refused: the team decides. */
  @Put(":id/schedule")
  async schedule(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.operationTimeSchema))
    body: z.infer<typeof schemas.operationTimeSchema>
  ) {
    await mustReachOperation(ctx, id);
    return unwrap(
      await Operations.scheduleOperation(ctx.clinic.id, ctx.branchIds, ctx.user.id, id, body)
    );
  }

  // ─── Message to the patient ─────────────────────────────────────────────────

  @Get(":id/message")
  async previewMessage(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Query(new ZodPipe(schemas.operationMessageQuerySchema))
    { kind }: z.infer<typeof schemas.operationMessageQuerySchema>
  ) {
    await mustReachOperation(ctx, id);
    const res = await Operations.previewOperationMessage(ctx.clinic.id, ctx.branchIds, id, kind);
    return { text: unwrap(res).text };
  }

  /** Sends it over WhatsApp, into the patient's conversation. */
  @Post(":id/message")
  @HttpCode(200)
  async sendMessage(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.operationMessageSchema))
    { kind, text }: z.infer<typeof schemas.operationMessageSchema>
  ) {
    await mustReachOperation(ctx, id);
    unwrap(
      await Operations.sendOperationMessage(
        ctx.clinic.id,
        ctx.branchIds,
        ctx.user.id,
        id,
        kind,
        text
      )
    );
  }

  // ─── What is added to a case ────────────────────────────────────────────────

  @Post(":id/checklist")
  async addChecklistItems(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.checklistItemsSchema))
    { labels }: z.infer<typeof schemas.checklistItemsSchema>
  ) {
    await mustReachOperation(ctx, id);
    unwrap(
      await Operations.addChecklistItems(ctx.clinic.id, ctx.branchIds, ctx.user.id, id, labels)
    );
  }

  @Post(":id/payments")
  async addPayment(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.operationPaymentSchema))
    body: z.infer<typeof schemas.operationPaymentSchema>
  ) {
    await mustReachOperation(ctx, id);
    unwrap(await Operations.addPayment(ctx.clinic.id, ctx.branchIds, ctx.user.id, id, body));
  }

  /** A slot to upload one file to, straight from the browser. */
  @Post(":id/attachments/upload")
  @HttpCode(200)
  async startUpload(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(newFileSchema)) body: z.infer<typeof newFileSchema>
  ) {
    await mustReachOperation(ctx, id);
    return unwrap(await startUpload(owner(ctx, id), body));
  }

  /** Records the file once it is uploaded. */
  @Post(":id/attachments")
  async addAttachment(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(uploadedFileSchema)) body: z.infer<typeof uploadedFileSchema>
  ) {
    await mustReachOperation(ctx, id);
    const file = unwrap(await finishUpload(owner(ctx, id), body));
    return Operations.createOperationAttachment({
      ...file,
      clinicId: ctx.clinic.id,
      operationId: id,
      uploadedById: ctx.user.id,
    });
  }
}

const owner = (ctx: ClinicContext, id: string) =>
  ({ clinicId: ctx.clinic.id, kind: "operations", id }) as const;

async function mustReachOperation(ctx: ClinicContext, id: string) {
  mustFind(
    await Operations.operationInScope(id, ctx.clinic.id, ctx.branchIds),
    "العملية غير موجودة"
  );
}
