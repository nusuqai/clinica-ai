import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Put } from "@nestjs/common";
import { z } from "zod";
import type { CurrentUser } from "@clinica/core/lib/auth-context";
import {
  aiAgentSchema,
  knowledgeDocSchema,
  unitPricesSchema,
  unitsSchema,
} from "@clinica/core/lib/validations/platform";
import * as Screens from "@clinica/core/server/screens/platform";
import * as Agents from "@clinica/core/server/services/aiAgents";
import * as Credit from "@clinica/core/server/services/aiCredit";
import * as Knowledge from "@clinica/core/server/services/knowledge";
import { AiSettingRoutes } from "../ai-agent/ai-setting-routes";
import { PlatformAdmin, User } from "../auth/access.decorators";
import { Target, type TargetClinic } from "../auth/target-clinic";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { activeSchema, enabledSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

/** The AI switches the clinic also has, for any clinic. */
@Controller("platform/clinics/:clinicId/ai-settings")
@PlatformAdmin()
export class PlatformAiSettingsController extends AiSettingRoutes {}

const note = z.string("بيانات غير صالحة").trim().max(500, "النص طويل جداً").optional();
const topUpSchema = unitsSchema("positive").extend({ note });
const adjustmentSchema = unitsSchema("signed").extend({ note });
const thresholdSchema = unitsSchema("nonNegative");

/** What the clinic may spend on AI replies and campaign messages. Every change of the
 *  balance is in its ledger, with who made it. */
@Controller("platform/clinics/:clinicId/units")
@PlatformAdmin()
export class ClinicUnitsController {
  @Get()
  units(@Target() { clinicId }: TargetClinic) {
    return Screens.clinicUnitsTab(clinicId);
  }

  @Post("top-up")
  @HttpCode(200)
  async topUp(
    @Target() { clinicId }: TargetClinic,
    @User() user: CurrentUser,
    @Body(new ZodPipe(topUpSchema)) { units, note }: z.infer<typeof topUpSchema>
  ) {
    return {
      unitBalance: await Credit.topUpClinicUnits(
        clinicId,
        Number(units),
        user.id,
        note || undefined
      ),
    };
  }

  /** A correction, up or down. */
  @Post("adjustment")
  @HttpCode(200)
  async adjust(
    @Target() { clinicId }: TargetClinic,
    @User() user: CurrentUser,
    @Body(new ZodPipe(adjustmentSchema)) { units, note }: z.infer<typeof adjustmentSchema>
  ) {
    return {
      unitBalance: await Credit.adjustClinicUnits(
        clinicId,
        Number(units),
        user.id,
        note || undefined
      ),
    };
  }

  /** What a reply to a patient, to the team, and a campaign message each cost it. */
  @Put("prices")
  async setPrices(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(unitPricesSchema)) body: z.infer<typeof unitPricesSchema>
  ) {
    await Credit.setClinicUnitPrices(clinicId, body);
  }

  /** Below this many, the clinic's admins are warned. */
  @Put("low-threshold")
  async setThreshold(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(thresholdSchema)) { units }: z.infer<typeof thresholdSchema>
  ) {
    await Credit.setClinicLowUnitsThreshold(clinicId, Number(units));
  }
}

/** The clinic's AI employees: who answers, how, and when. */
@Controller("platform/clinics/:clinicId/agents")
@PlatformAdmin()
export class ClinicAgentsController {
  /** With the clinic's AI settings and instructions, which are on the same tab. */
  @Get()
  list(@Target() { clinicId }: TargetClinic) {
    return Screens.clinicAgentsTab(clinicId);
  }

  @Post()
  async create(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(aiAgentSchema)) body: z.infer<typeof aiAgentSchema>
  ) {
    return unwrap(await Agents.createAiAgent(clinicId, body));
  }

  /** On: numbers without agents of their own go to the reception agent, which hands
   *  patients to the branches' agents. */
  @Put("branch-routing")
  async setBranchRouting(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(enabledSchema)) { enabled }: z.infer<typeof enabledSchema>
  ) {
    unwrap(await Agents.setBranchRouting(clinicId, enabled));
  }

  @Put(":id")
  async update(
    @Target() { clinicId }: TargetClinic,
    @Id() id: string,
    @Body(new ZodPipe(aiAgentSchema)) body: z.infer<typeof aiAgentSchema>
  ) {
    unwrap(await Agents.updateAiAgent(clinicId, id, body));
  }

  @Delete(":id")
  async remove(@Target() { clinicId }: TargetClinic, @Id() id: string) {
    unwrap(await Agents.deleteAiAgent(clinicId, id));
  }
}

/** What the agent can look up. The platform team writes it: a document's `slug` and
 *  `summary` are how the model finds it, so a poor one is never opened. */
@Controller("platform/clinics/:clinicId/knowledge")
@PlatformAdmin()
export class ClinicKnowledgeController {
  @Get()
  list(@Target() { clinicId }: TargetClinic) {
    return Screens.clinicKnowledgeTab(clinicId);
  }

  @Post()
  async create(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(knowledgeDocSchema)) body: z.infer<typeof knowledgeDocSchema>
  ) {
    return unwrap(await Knowledge.createKnowledgeDoc(clinicId, body));
  }

  @Put(":id")
  async update(
    @Target() { clinicId }: TargetClinic,
    @Id() id: string,
    @Body(new ZodPipe(knowledgeDocSchema)) body: z.infer<typeof knowledgeDocSchema>
  ) {
    unwrap(await Knowledge.updateKnowledgeDoc(clinicId, id, body));
  }

  @Patch(":id/active")
  async setActive(
    @Target() { clinicId }: TargetClinic,
    @Id() id: string,
    @Body(new ZodPipe(activeSchema)) { isActive }: z.infer<typeof activeSchema>
  ) {
    unwrap(await Knowledge.setKnowledgeDocActive(clinicId, id, isActive));
  }

  @Delete(":id")
  async remove(@Target() { clinicId }: TargetClinic, @Id() id: string) {
    unwrap(await Knowledge.deleteKnowledgeDoc(clinicId, id));
  }
}
