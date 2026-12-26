import { Body, Controller, Get, HttpCode, Post } from "@nestjs/common";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { completeVisitSchema } from "@clinica/core/lib/validations/appointments";
import { authorizeCompletion } from "@clinica/core/server/services/appointmentAccess";
import * as Completion from "@clinica/core/server/services/completion";
import { ClinicMember, Ctx } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { allowed, unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/** Finishing a visit with what was done in it: for the team, and for the visit's doctor. */
@Controller("appointments/:id/completion")
@ClinicMember("ADMIN", "STAFF", "DOCTOR")
export class CompletionController {
  /** The visit's lines, what can be added to it, and its unpaid packages. */
  @Get()
  async draft(@Ctx() ctx: ClinicContext, @Id() id: string) {
    allowed(await authorizeCompletion(ctx, id));
    return unwrap(await Completion.getCompletionDraft(id, ctx.clinic.id));
  }

  @Post()
  @HttpCode(200)
  async complete(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(completeVisitSchema)) body: z.infer<typeof completeVisitSchema>
  ) {
    allowed(await authorizeCompletion(ctx, id));
    const visit = { ...body, appointmentId: id };
    return unwrap(await Completion.completeVisit(ctx.clinic.id, ctx.user.id, visit));
  }
}
