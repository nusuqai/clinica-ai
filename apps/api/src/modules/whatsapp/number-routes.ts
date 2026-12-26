import {
  Body,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Post,
  Put,
  UnprocessableEntityException,
} from "@nestjs/common";
import type { z } from "zod";
import * as schemas from "@clinica/core/lib/validations/whatsapp";
import * as Numbers from "@clinica/core/server/services/evolutionConnection";
import { Target, type TargetClinic } from "../auth/target-clinic";
import { Id } from "../../core/http/id.param";
import { mustFind } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/**
 * A clinic's WhatsApp numbers, linked by scanning a QR. The clinic manages its own
 * (NumbersController; a member limited to some branches, those branches' numbers) and the
 * platform console any clinic's (PlatformNumbersController). The official (Meta) number is
 * set up by the platform; here it can only be made the main one or given to a branch.
 */
export abstract class NumberRoutes {
  /** Links a new number: answers the QR to scan, and a pairing code if a phone is given. */
  @Post()
  async link(
    @Target() clinic: TargetClinic,
    @Body(new ZodPipe(schemas.newNumberSchema))
    { phone, branchId }: z.infer<typeof schemas.newNumberSchema>
  ) {
    return answer(await Numbers.startEvolutionFor(clinic, null, phone, branchId ?? null));
  }

  /** The same for a number the clinic already has; its branch stays. */
  @Post(":id/link")
  @HttpCode(200)
  async relink(
    @Target() clinic: TargetClinic,
    @Id() id: string,
    @Body(new ZodPipe(schemas.relinkNumberSchema))
    { phone }: z.infer<typeof schemas.relinkNumberSchema>
  ) {
    await mustReachNumber(clinic, id);
    return answer(await Numbers.startEvolutionFor(clinic, id, phone));
  }

  /** Whether the phone is linked, the QR while it isn't, and the history import. */
  @Get(":id/status")
  async status(@Target() clinic: TargetClinic, @Id() id: string) {
    await mustReachNumber(clinic, id);
    return answer(await Numbers.evolutionStatusFor(clinic, id));
  }

  /** Imports the chats of the last 90 days, or continues an import that stopped. */
  @Post(":id/history-sync")
  @HttpCode(200)
  async syncHistory(
    @Target() clinic: TargetClinic,
    @Id() id: string,
    @Body(new ZodPipe(schemas.historySyncSchema))
    { mode }: z.infer<typeof schemas.historySyncSchema>
  ) {
    await mustReachNumber(clinic, id);
    return answer(await Numbers.syncHistoryFor(clinic, id, mode));
  }

  /** Stops the import. What it brought in stays. */
  @Delete(":id/history-sync")
  async stopSync(@Target() clinic: TargetClinic, @Id() id: string) {
    await mustReachNumber(clinic, id);
    return answer(await Numbers.stopSyncFor(clinic, id));
  }

  /** Logs the phone out. The conversations stay. */
  @Post(":id/disconnect")
  @HttpCode(200)
  async disconnect(@Target() clinic: TargetClinic, @Id() id: string) {
    await mustReachNumber(clinic, id);
    return answer(await Numbers.disconnectEvolutionFor(clinic, id));
  }

  /** What deleting the number would delete with it. */
  @Get(":id/removal-impact")
  async removalImpact(@Target() clinic: TargetClinic, @Id() id: string) {
    await mustReachNumber(clinic, id);
    return answer(await Numbers.removalImpactFor(clinic, id)).impact;
  }

  /** Deletes the number with every message that went through it. */
  @Delete(":id")
  async remove(@Target() clinic: TargetClinic, @Id() id: string) {
    await mustReachNumber(clinic, id);
    answer(await Numbers.deleteNumberFor(clinic, id));
  }

  @Put(":id/primary")
  async makePrimary(@Target() clinic: TargetClinic, @Id() id: string) {
    await mustReachNumber(clinic, id);
    answer(await Numbers.setPrimaryFor(clinic, id));
  }

  @Put(":id/branch")
  async setBranch(
    @Target() clinic: TargetClinic,
    @Id() id: string,
    @Body(new ZodPipe(schemas.numberBranchSchema))
    { branchId }: z.infer<typeof schemas.numberBranchSchema>
  ) {
    await mustReachNumber(clinic, id);
    answer(await Numbers.setBranchFor(clinic, id, branchId));
  }
}

async function mustReachNumber(clinic: TargetClinic, id: string) {
  mustFind(await Numbers.numberInScope(clinic, id), Numbers.NOT_YOURS);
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
