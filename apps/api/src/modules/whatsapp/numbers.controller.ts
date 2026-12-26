import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Post,
  Put,
  UnprocessableEntityException,
} from "@nestjs/common";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as schemas from "@clinica/core/lib/validations/whatsapp";
import * as Numbers from "@clinica/core/server/services/evolutionConnection";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { mustFind } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/**
 * The clinic's own WhatsApp numbers: it links them by scanning a QR. A member limited to
 * some branches manages those branches' numbers. The official (Meta) number is set up by
 * the platform; here it can only be made the main one or given to a branch.
 */
@Controller("whatsapp/numbers")
@RequirePermission("whatsapp")
export class NumbersController {
  /** Links a new number: answers the QR to scan, and a pairing code if a phone is given. */
  @Post()
  async link(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(schemas.newNumberSchema))
    { phone, branchId }: z.infer<typeof schemas.newNumberSchema>
  ) {
    return answer(await Numbers.startEvolutionFor(manager(ctx), null, phone, branchId ?? null));
  }

  /** The same for a number the clinic already has; its branch stays. */
  @Post(":id/link")
  @HttpCode(200)
  async relink(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.relinkNumberSchema))
    { phone }: z.infer<typeof schemas.relinkNumberSchema>
  ) {
    await mustReachNumber(ctx, id);
    return answer(await Numbers.startEvolutionFor(manager(ctx), id, phone));
  }

  /** Whether the phone is linked, the QR while it isn't, and the history import. */
  @Get(":id/status")
  async status(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachNumber(ctx, id);
    return answer(await Numbers.evolutionStatusFor(manager(ctx), id));
  }

  /** Imports the chats of the last 90 days, or continues an import that stopped. */
  @Post(":id/history-sync")
  @HttpCode(200)
  async syncHistory(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.historySyncSchema))
    { mode }: z.infer<typeof schemas.historySyncSchema>
  ) {
    await mustReachNumber(ctx, id);
    return answer(await Numbers.syncHistoryFor(manager(ctx), id, mode));
  }

  /** Stops the import. What it brought in stays. */
  @Delete(":id/history-sync")
  async stopSync(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachNumber(ctx, id);
    return answer(await Numbers.stopSyncFor(manager(ctx), id));
  }

  /** Logs the phone out. The conversations stay. */
  @Post(":id/disconnect")
  @HttpCode(200)
  async disconnect(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachNumber(ctx, id);
    return answer(await Numbers.disconnectEvolutionFor(manager(ctx), id));
  }

  /** What deleting the number would delete with it. */
  @Get(":id/removal-impact")
  async removalImpact(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachNumber(ctx, id);
    return answer(await Numbers.removalImpactFor(manager(ctx), id)).impact;
  }

  /** Deletes the number with every message that went through it. */
  @Delete(":id")
  async remove(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachNumber(ctx, id);
    answer(await Numbers.deleteNumberFor(manager(ctx), id));
  }

  @Put(":id/primary")
  async makePrimary(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachNumber(ctx, id);
    answer(await Numbers.setPrimaryFor(manager(ctx), id));
  }

  @Put(":id/branch")
  async setBranch(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.numberBranchSchema))
    { branchId }: z.infer<typeof schemas.numberBranchSchema>
  ) {
    await mustReachNumber(ctx, id);
    answer(await Numbers.setBranchFor(manager(ctx), id, branchId));
  }
}

const manager = (ctx: ClinicContext): Numbers.NumberManager => ({
  clinicId: ctx.clinic.id,
  branchIds: ctx.branchIds,
});

async function mustReachNumber(ctx: ClinicContext, id: string) {
  mustFind(await Numbers.numberInScope(manager(ctx), id), Numbers.NOT_YOURS);
}

type Failure = { ok: false; error: string } | Numbers.EvolutionActionError;

/** The service's answer without its `ok`. The web tells a number that is gone (404, its
 *  card closes) from one that failed (422, the reason shows). */
function answer<T extends { ok: true }>(res: T | Failure): Omit<T, "ok"> {
  if (res.ok) {
    const { ok: _, ...data } = res;
    return data;
  }
  if ("error" in res) throw new UnprocessableEntityException(res.error);
  if (res.reason === "not_configured") throw new NotFoundException(Numbers.NOT_YOURS);
  throw new UnprocessableEntityException(res.message ?? "تعذّر الاتصال بخادم واتساب.");
}
