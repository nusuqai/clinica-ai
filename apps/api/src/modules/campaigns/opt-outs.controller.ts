import { Body, Controller, Get, HttpCode, Post, Query } from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { optOutAddressSchema, optOutsSchema } from "@clinica/core/lib/validations/campaigns";
import { optOutsPage } from "@clinica/core/server/screens/campaigns";
import { addOptOuts } from "@clinica/core/server/services/campaigns/manage";
import { removeOptOut } from "@clinica/core/server/services/campaigns/optOut";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { ZodPipe } from "../../core/http/zod.pipe";

const querySchema = z.object({ query: z.string("بيانات غير صالحة").optional() });

/** Who asked for no more campaigns. Patients who reply «إيقاف» are added by themselves. */
@Controller("campaigns/opt-outs")
@RequirePermission("campaigns")
export class OptOutsController {
  @Get()
  list(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(querySchema)) { query }: z.infer<typeof querySchema>
  ) {
    return optOutsPage(ctx.clinic.id, query);
  }

  /** The phones in a pasted text. Answers how many were added, and what wasn't a phone. */
  @Post()
  @HttpCode(200)
  add(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(optOutsSchema)) { text }: z.infer<typeof optOutsSchema>
  ) {
    return addOptOuts(ctx.clinic.id, ctx.user.id, text);
  }

  @Post("remove")
  @HttpCode(200)
  async remove(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(optOutAddressSchema)) { address }: z.infer<typeof optOutAddressSchema>
  ) {
    await removeOptOut(ctx.clinic.id, address);
  }
}
