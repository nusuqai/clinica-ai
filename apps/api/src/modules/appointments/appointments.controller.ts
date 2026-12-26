import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
  UnprocessableEntityException,
} from "@nestjs/common";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { offsetRequest, pageRequest } from "@clinica/core/lib/pagination";
import * as schemas from "@clinica/core/lib/validations/appointments";
import { appointmentOptions } from "@clinica/core/server/screens/admin";
import { appointmentPage } from "@clinica/core/server/screens/appointment";
import * as Appointments from "@clinica/core/server/services/appointments";
import { bookOnBehalf } from "@clinica/core/server/services/bookOnBehalf";
import * as Booking from "@clinica/core/server/services/booking";
import { appointmentInScope } from "@clinica/core/server/services/branchScope";
import { ClinicMember, Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { mustFind, unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/** Members limited to some branches reach only the appointments in them. */
@Controller("appointments")
@RequirePermission("appointments")
export class AppointmentsController {
  /** A page, or with `offset` the rows after the ones a list already shows. */
  @Get()
  @RequirePermission("appointments", "doctors")
  list(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(schemas.appointmentQuerySchema))
    { page, offset, ...filters }: z.infer<typeof schemas.appointmentQuerySchema>
  ) {
    return Appointments.listAppointments(
      ctx.clinic.id,
      { ...filters, branchScope: ctx.branchIds },
      offset === undefined ? pageRequest(page) : offsetRequest(offset)
    );
  }

  /** The doctors and branches the board filters by and books with. */
  @Get("options")
  options(@Ctx() ctx: ClinicContext) {
    return appointmentOptions(ctx);
  }

  /** One visit's page: its patient's, its doctor's, or the team's, each seeing what they may. */
  @Get(":id")
  @ClinicMember()
  async detail(@Ctx() ctx: ClinicContext, @Id() id: string) {
    return unwrap(await appointmentPage(ctx, id));
  }

  /** Books for a patient. Booked by the clinic itself, so it is confirmed at once. */
  @Post()
  async book(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(schemas.bookOnBehalfSchema)) body: z.infer<typeof schemas.bookOnBehalfSchema>
  ) {
    const res = await bookOnBehalf({
      ...body,
      clinicId: ctx.clinic.id,
      scope: ctx.branchIds,
      actorUserId: ctx.user.id,
    });
    if (!res.ok) throw new UnprocessableEntityException(res.error);
    const { appointmentId, mode, orderNumber } = res;
    return { appointmentId, mode, orderNumber };
  }

  /** Finishing a visit with what was done in it is a different route: completion. */
  @Put(":id/status")
  async setStatus(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.statusSchema)) body: z.infer<typeof schemas.statusSchema>
  ) {
    await mustReachAppointment(ctx, id);
    unwrap(
      await Appointments.changeStatus(ctx.clinic.id, id, body.status, body.cancellationReason)
    );
  }

  /** Prices a «يُحدَّد بعد الخدمة» line. */
  @Put(":id/items/:itemId/price")
  async setItemPrice(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Id("itemId") itemId: string,
    @Body(new ZodPipe(schemas.itemPriceSchema)) body: z.infer<typeof schemas.itemPriceSchema>
  ) {
    await mustReachAppointment(ctx, id);
    unwrap(await Appointments.setItemPrice(ctx.clinic.id, id, itemId, body.price));
  }

  // ─── Day-only visits: the team agrees the time with the patient ─────────────

  @Put(":id/time")
  async setTime(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.appointmentTimeSchema))
    body: z.infer<typeof schemas.appointmentTimeSchema>
  ) {
    await mustReachAppointment(ctx, id);
    return unwrap(await Appointments.setScheduledTime(id, body.time, ctx.clinic.id));
  }

  /** The days it can be moved to. */
  @Get(":id/day-only-dates")
  async dates(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachAppointment(ctx, id);
    return Booking.dayOnlyDatesFor(ctx.clinic.id, id, ctx.branchIds);
  }

  @Put(":id/date")
  async move(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.moveSchema)) body: z.infer<typeof schemas.moveSchema>
  ) {
    await mustReachAppointment(ctx, id);
    return unwrap(
      await Booking.moveDayOnlyAppointment({
        ...body,
        appointmentId: id,
        clinicId: ctx.clinic.id,
        branchScope: ctx.branchIds,
      })
    );
  }
}

export async function mustReachAppointment(ctx: ClinicContext, id: string) {
  mustFind(await appointmentInScope(id, ctx.clinic.id, ctx.branchIds), "الموعد غير موجود");
}
