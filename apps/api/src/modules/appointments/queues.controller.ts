import { Body, Controller, HttpCode, Post, Put } from "@nestjs/common";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { queueInScope } from "@clinica/core/server/services/branchScope";
import * as Queue from "@clinica/core/server/services/queue";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { mustReachAppointment } from "./appointments.controller";
import { Id } from "../../core/http/id.param";
import { mustFind, unwrap } from "../../core/http/result";
import { enabledSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

/** Running a doctor's queue on the day. Reading it is `GET /doctors/:id/queue`. */
@Controller()
@RequirePermission("appointments", "doctors")
export class QueuesController {
  /** "Next patient": finishes the one being served and calls the next. */
  @Post("queues/:id/next")
  @HttpCode(200)
  async next(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await this.mustReachQueue(ctx, id);
    return unwrap(await Queue.completeCurrentAndAdvance(id));
  }

  /** Whether patients see the number being served. */
  @Put("queues/:id/tracking")
  async setTracking(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(enabledSchema)) body: z.infer<typeof enabledSchema>
  ) {
    await this.mustReachQueue(ctx, id);
    unwrap(await Queue.toggleQueueTracking(id, body.enabled));
  }

  private async mustReachQueue(ctx: ClinicContext, id: string) {
    mustFind(await queueInScope(id, ctx.clinic.id, ctx.branchIds), "الطابور غير موجود");
  }

  // ─── One patient in the queue ───────────────────────────────────────────────

  /** Checks a patient in, giving them the next number (first come, first served). */
  @Post("appointments/:id/arrive")
  @HttpCode(200)
  async arrive(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachAppointment(ctx, id);
    return unwrap(await Queue.markArrived(id));
  }

  /** Called but not there. They keep their number and can be recalled. */
  @Post("appointments/:id/skip")
  @HttpCode(200)
  async skip(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachAppointment(ctx, id);
    unwrap(await Queue.skipOrder(id));
  }

  @Post("appointments/:id/recall")
  @HttpCode(200)
  async recall(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachAppointment(ctx, id);
    return unwrap(await Queue.recallOrder(id));
  }
}
