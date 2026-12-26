import { Body, Controller, Get, HttpCode, Post, Query } from "@nestjs/common";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as schemas from "@clinica/core/lib/validations/booking";
import * as Options from "@clinica/core/server/services/bookingOptions";
import { doctorInScope } from "@clinica/core/server/services/branchScope";
import * as Doctors from "@clinica/core/server/services/doctors";
import { ClinicMember, Ctx } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { mustFind, unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

const DAYS_AHEAD = 60;

/** What can be booked with a doctor, and for how much. For patients, and for the team booking
 *  for one: a member limited to some branches is only offered times in them. */
@Controller("booking")
@ClinicMember()
export class BookingOptionsController {
  @Get("doctors/:id/services")
  async services(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachDoctor(ctx, id);
    return Options.listBookableServices(ctx.clinic.id, id);
  }

  @Get("doctors/:id/days")
  async days(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Query(new ZodPipe(schemas.visitQuerySchema)) visit: z.infer<typeof schemas.visitQuerySchema>
  ) {
    await mustReachDoctor(ctx, id);
    return Doctors.getAvailableDaysForBooking(id, DAYS_AHEAD, ctx.branchIds, visit);
  }

  /** The free start times of a day of fixed times. */
  @Get("doctors/:id/slots")
  async slots(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Query(new ZodPipe(schemas.visitDayQuerySchema))
    { date, ...visit }: z.infer<typeof schemas.visitDayQuerySchema>
  ) {
    await mustReachDoctor(ctx, id);
    const day = new Date(date);
    const slots = await Doctors.getAvailableSlotsForBooking(id, day, ctx.branchIds, visit);
    return slots.map(({ id, startTime, endTime }) => ({ id, startTime, endTime }));
  }

  /** The state of any other day: `{ queue }`, null when the doctor has none that day. */
  @Get("doctors/:id/queue")
  async queue(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Query(new ZodPipe(schemas.visitDayQuerySchema))
    { date, serviceIds }: z.infer<typeof schemas.visitDayQuerySchema>
  ) {
    await mustReachDoctor(ctx, id);
    return { queue: await Options.getQueueDay(id, new Date(date), serviceIds, ctx.branchIds) };
  }

  @Post("preview")
  @HttpCode(200)
  async preview(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(schemas.previewBookingSchema))
    body: z.infer<typeof schemas.previewBookingSchema>
  ) {
    return unwrap(await Options.previewBooking(ctx, body));
  }
}

async function mustReachDoctor(ctx: ClinicContext, id: string) {
  mustFind(await doctorInScope(id, ctx.clinic.id, ctx.branchIds), "الطبيب غير موجود");
}
