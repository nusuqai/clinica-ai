import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { pageRequest } from "@clinica/core/lib/pagination";
import * as schemas from "@clinica/core/lib/validations/appointments";
import { ruleDraftSchema } from "@clinica/core/lib/validations/availability";
import { doctorProfileSchema } from "@clinica/core/lib/validations/doctor";
import * as Screens from "@clinica/core/server/screens/doctor";
import * as Appointments from "@clinica/core/server/services/appointments";
import * as Portal from "@clinica/core/server/services/doctorPortal";
import * as Doctors from "@clinica/core/server/services/doctors";
import { updateOwnProfile } from "@clinica/core/server/services/doctorWrites";
import { ClinicMember, Ctx } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { mustFind, unwrap } from "../../core/http/result";
import { activeSchema, pageSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const DAYS_AHEAD = 30;

const appointmentsSchema = schemas.appointmentQuerySchema.pick({
  status: true,
  patientQuery: true,
  date: true,
  page: true,
});
const patientsSchema = pageSchema.extend({ query: z.string("بيانات غير صالحة").optional() });

/** Everything here is the signed-in doctor's own; another doctor's rows aren't found. */
@Controller("doctor")
@ClinicMember("DOCTOR")
export class DoctorPortalController {
  /** Around every page. 403 when the member's doctor row was deleted. */
  @Get("shell")
  async shell(@Ctx() ctx: ClinicContext) {
    await me(ctx);
    return Screens.doctorShell(ctx);
  }

  @Get("home")
  async home(@Ctx() ctx: ClinicContext) {
    return Screens.doctorHome(await me(ctx));
  }

  /** Read only: the clinic's team runs the cases. */
  @Get("operations")
  async operations(@Ctx() ctx: ClinicContext) {
    return Screens.doctorOperations(ctx.clinic.id, await me(ctx));
  }

  @Get("profile")
  async profile(@Ctx() ctx: ClinicContext) {
    return unwrap(await Screens.doctorProfile(ctx.clinic.id, await me(ctx)));
  }

  @Put("profile")
  async updateProfile(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(doctorProfileSchema)) body: z.infer<typeof doctorProfileSchema>
  ) {
    unwrap(await updateOwnProfile(ctx.clinic.id, await me(ctx), body));
  }

  @Get("patients")
  async patients(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(patientsSchema)) { page, query }: z.infer<typeof patientsSchema>
  ) {
    return Portal.listOwnPatients(await me(ctx), pageRequest(page), query);
  }

  /** Only someone they have an appointment with; then the clinic's whole record of them. */
  @Get("patients/:id")
  async patient(@Ctx() ctx: ClinicContext, @Id() id: string) {
    return unwrap(await Screens.doctorPatient(ctx, id));
  }

  // ─── Appointments ───────────────────────────────────────────────────────────

  @Get("appointments")
  async appointments(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(appointmentsSchema))
    { page, ...filters }: z.infer<typeof appointmentsSchema>
  ) {
    return Portal.listOwnAppointments(await me(ctx), ctx.clinic.id, filters, pageRequest(page));
  }

  @Put("appointments/:id/status")
  async setStatus(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.statusSchema)) body: z.infer<typeof schemas.statusSchema>
  ) {
    await mustOwnAppointment(ctx, id);
    unwrap(
      await Appointments.changeStatus(ctx.clinic.id, id, body.status, body.cancellationReason)
    );
  }

  /** Day-only visit: the time agreed with the patient. */
  @Put("appointments/:id/time")
  async setTime(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.appointmentTimeSchema))
    body: z.infer<typeof schemas.appointmentTimeSchema>
  ) {
    await mustOwnAppointment(ctx, id);
    return unwrap(await Appointments.setScheduledTime(id, body.time, ctx.clinic.id));
  }

  /** Prices a «يُحدَّد بعد الخدمة» line. */
  @Put("appointments/:id/items/:itemId/price")
  async setItemPrice(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Id("itemId") itemId: string,
    @Body(new ZodPipe(schemas.itemPriceSchema)) body: z.infer<typeof schemas.itemPriceSchema>
  ) {
    await mustOwnAppointment(ctx, id);
    unwrap(await Appointments.setItemPrice(ctx.clinic.id, id, itemId, body.price));
  }

  @Put("appointments/:id/notes")
  async setNotes(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(schemas.doctorNotesSchema)) body: z.infer<typeof schemas.doctorNotesSchema>
  ) {
    await mustOwnAppointment(ctx, id);
    await Portal.setDoctorNotes(id, body.notes);
  }

  // ─── Schedule ───────────────────────────────────────────────────────────────

  @Get("rules")
  async rules(@Ctx() ctx: ClinicContext) {
    return Screens.doctorRules(ctx.clinic.id, await me(ctx));
  }

  @Get("slots")
  async slots(@Ctx() ctx: ClinicContext) {
    return Screens.doctorSlots(await me(ctx));
  }

  @Post("rules")
  async createRule(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(ruleDraftSchema)) body: z.infer<typeof ruleDraftSchema>
  ) {
    const doctorId = await me(ctx);
    return unwrap(await Doctors.createRule({ ...body, doctorId, clinicId: ctx.clinic.id }));
  }

  @Patch("rules/:id")
  async setRuleActive(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(activeSchema)) body: z.infer<typeof activeSchema>
  ) {
    await mustOwnRule(ctx, id);
    unwrap(await Doctors.toggleRuleActive(id, body.isActive));
  }

  /** Its free future slots go with it. */
  @Delete("rules/:id")
  async deleteRule(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustOwnRule(ctx, id);
    unwrap(await Doctors.deleteRule(id));
  }

  /** Adds the slots still missing for the coming days; answers how many. */
  @Post("rules/:id/slots")
  async generateSlots(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustOwnRule(ctx, id);
    return unwrap(await Doctors.generateSlotsForRule(id, DAYS_AHEAD));
  }

  /** Blocks a free slot, or opens a blocked one. */
  @Post("slots/:id/toggle-blocked")
  @HttpCode(200)
  async toggleSlot(@Ctx() ctx: ClinicContext, @Id() id: string) {
    mustFind(await Portal.ownsSlot(await me(ctx), id), "الموعد غير موجود");
    unwrap(await Doctors.toggleSlotBlocked(id));
  }
}

/** The caller's own doctor row. A DOCTOR member may have none (it was deleted). */
async function me(ctx: ClinicContext): Promise<string> {
  const id = await Portal.ownDoctorId(ctx);
  if (!id) throw new ForbiddenException("غير مصرح");
  return id;
}

async function mustOwnAppointment(ctx: ClinicContext, id: string) {
  mustFind(await Portal.ownsAppointment(await me(ctx), id), "الموعد غير موجود");
}

async function mustOwnRule(ctx: ClinicContext, id: string) {
  mustFind(await Portal.ownsRule(await me(ctx), id), "القاعدة غير موجودة");
}
