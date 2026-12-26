import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Query } from "@nestjs/common";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { dayQuerySchema } from "@clinica/core/lib/validations/appointments";
import { ruleDraftSchema } from "@clinica/core/lib/validations/availability";
import * as Admin from "@clinica/core/server/screens/admin";
import * as Scope from "@clinica/core/server/services/branchScope";
import * as Doctors from "@clinica/core/server/services/doctors";
import { getDayQueueView } from "@clinica/core/server/services/queue";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { mustReachDoctor } from "./doctors.controller";
import { Id } from "../../core/http/id.param";
import { mustFind, unwrap } from "../../core/http/result";
import { activeSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const DAYS_AHEAD = 30;

/** When a doctor can be booked: the weekly rules, and the slots and queues they make.
 *  Members limited to some branches see and change only what is in them. */
@Controller()
@RequirePermission("doctors")
export class SchedulesController {
  /** The rules as they stand, and the services a rule can be kept for. */
  @Get("doctors/:id/availability")
  async availability(@Ctx() ctx: ClinicContext, @Id() doctorId: string) {
    await mustReachDoctor(ctx, doctorId);
    return Admin.doctorRulesTab(ctx, doctorId);
  }

  /** The coming days with slots or a queue, and how full each is. */
  @Get("doctors/:id/days")
  async days(@Ctx() ctx: ClinicContext, @Id() doctorId: string) {
    await mustReachDoctor(ctx, doctorId);
    return Admin.doctorDaysTab(ctx, doctorId);
  }

  /** The rules as the edit form takes them. */
  @Get("doctors/:id/rules")
  async rules(@Ctx() ctx: ClinicContext, @Id() doctorId: string) {
    await mustReachDoctor(ctx, doctorId);
    return Doctors.listRuleDrafts(doctorId, ctx.clinic.id, ctx.branchIds);
  }

  @Post("doctors/:id/rules")
  async createRule(
    @Ctx() ctx: ClinicContext,
    @Id() doctorId: string,
    @Body(new ZodPipe(ruleDraftSchema)) body: z.infer<typeof ruleDraftSchema>
  ) {
    await mustReachDoctor(ctx, doctorId);
    mustFind(
      await Scope.branchInScope(body.branchId, ctx.clinic.id, ctx.branchIds),
      "الفرع غير موجود"
    );
    return unwrap(await Doctors.createRule({ ...body, doctorId, clinicId: ctx.clinic.id }));
  }

  @Get("doctors/:id/slots")
  async slots(
    @Ctx() ctx: ClinicContext,
    @Id() doctorId: string,
    @Query(new ZodPipe(dayQuerySchema)) { date }: z.infer<typeof dayQuerySchema>
  ) {
    await mustReachDoctor(ctx, doctorId);
    return Doctors.listDaySlots(doctorId, ctx.clinic.id, ctx.branchIds, date);
  }

  /** `queue` is null on a day without one. */
  @Get("doctors/:id/queue")
  @RequirePermission("appointments", "doctors")
  async queue(
    @Ctx() ctx: ClinicContext,
    @Id() doctorId: string,
    @Query(new ZodPipe(dayQuerySchema)) { date }: z.infer<typeof dayQuerySchema>
  ) {
    return { queue: await getDayQueueView(ctx.clinic.id, doctorId, date, ctx.branchIds) };
  }

  // ─── One rule ───────────────────────────────────────────────────────────────

  @Patch("availability-rules/:id")
  async setRuleActive(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(activeSchema)) body: z.infer<typeof activeSchema>
  ) {
    await this.mustReachRule(ctx, id);
    unwrap(await Doctors.toggleRuleActive(id, body.isActive));
  }

  /** Its free future slots go with it. */
  @Delete("availability-rules/:id")
  async deleteRule(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await this.mustReachRule(ctx, id);
    unwrap(await Doctors.deleteRule(id));
  }

  /** Adds the slots still missing for the coming days; answers how many. */
  @Post("availability-rules/:id/slots")
  async generateSlots(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await this.mustReachRule(ctx, id);
    return unwrap(await Doctors.generateSlotsForRule(id, DAYS_AHEAD));
  }

  private async mustReachRule(ctx: ClinicContext, id: string) {
    mustFind(await Scope.ruleInScope(id, ctx.clinic.id, ctx.branchIds), "القاعدة غير موجودة");
  }

  /** Blocks a free slot, or opens a blocked one. */
  @Post("slots/:id/toggle-blocked")
  @HttpCode(200)
  async toggleSlot(@Ctx() ctx: ClinicContext, @Id() id: string) {
    mustFind(await Scope.slotInScope(id, ctx.clinic.id, ctx.branchIds), "الموعد غير موجود");
    unwrap(await Doctors.toggleSlotBlocked(id));
  }
}
