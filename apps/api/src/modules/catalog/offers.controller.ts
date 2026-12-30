import { Body, Controller, Delete, Get, Patch, Post, Put, Query } from "@nestjs/common";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { offerInputSchema } from "@clinica/core/lib/validations/catalog";
import * as Admin from "@clinica/core/server/screens/admin";
import * as Offers from "@clinica/core/server/services/offers";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { activeSchema, branchSchema, type BranchQuery } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

/** Discounts. A permission of their own, separate from editing the catalog. */
@Controller("offers")
@RequirePermission("offers")
export class OffersController {
  /** The offers, and everything one can be put on. */
  @Get()
  list(@Ctx() ctx: ClinicContext, @Query(new ZodPipe(branchSchema)) { branch }: BranchQuery) {
    return Admin.offersPage(ctx, branch);
  }

  @Post()
  async create(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(offerInputSchema)) body: z.infer<typeof offerInputSchema>
  ) {
    return unwrap(await Offers.createOffer(ctx.clinic.id, ctx.branchIds, ctx.user.id, body));
  }

  @Put(":id")
  async update(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(offerInputSchema)) body: z.infer<typeof offerInputSchema>
  ) {
    unwrap(await Offers.updateOffer(ctx.clinic.id, ctx.branchIds, id, body));
  }

  @Patch(":id")
  async setActive(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(activeSchema)) body: z.infer<typeof activeSchema>
  ) {
    unwrap(await Offers.setOfferActive(ctx.clinic.id, ctx.branchIds, id, body.isActive));
  }

  @Post(":id/duplicate")
  async duplicate(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Offers.duplicateOffer(ctx.clinic.id, ctx.branchIds, ctx.user.id, id));
  }

  @Delete(":id")
  async remove(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Offers.deleteOffer(ctx.clinic.id, ctx.branchIds, id));
  }
}
