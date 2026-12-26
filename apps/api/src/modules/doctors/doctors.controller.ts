import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { pageRequest } from "@clinica/core/lib/pagination";
import { addDoctorSchema, editDoctorSchema } from "@clinica/core/lib/validations/doctor";
import * as Admin from "@clinica/core/server/screens/admin";
import * as Scope from "@clinica/core/server/services/branchScope";
import * as Doctors from "@clinica/core/server/services/doctors";
import * as Writes from "@clinica/core/server/services/doctorWrites";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { mustFind, unwrap } from "../../core/http/result";
import { activeSchema, pageSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const text = z.string("بيانات غير صالحة").optional();
const querySchema = pageSchema.extend({
  query: text,
  specialtyId: text,
  branchId: text,
  status: text,
});

/** The clinic's doctors. A member limited to some branches reaches the doctors who work
 *  in one of them. */
@Controller("doctors")
@RequirePermission("doctors")
export class DoctorsController {
  @Get()
  list(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(querySchema)) { page, ...filters }: z.infer<typeof querySchema>
  ) {
    return Doctors.listDoctorItems(
      ctx.clinic.id,
      { ...filters, branchScope: ctx.branchIds },
      pageRequest(page)
    );
  }

  /** What the list filters by, and what a new doctor is given. */
  @Get("options")
  options(@Ctx() ctx: ClinicContext) {
    return Admin.doctorOptions(ctx);
  }

  @Get(":id")
  async detail(@Ctx() ctx: ClinicContext, @Id() id: string) {
    return unwrap(await Admin.doctorPage(ctx, id));
  }

  /** The clinic's services, and which of them the doctor provides. */
  @Get(":id/services")
  async services(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustReachDoctor(ctx, id);
    return Admin.doctorServicesTab(ctx, id);
  }

  /** With the availability rules drafted for them. */
  @Post()
  async create(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(addDoctorSchema)) body: z.infer<typeof addDoctorSchema>
  ) {
    return unwrap(await Writes.createDoctorFromForm(ctx.clinic.id, ctx.branchIds, body));
  }

  @Put(":id")
  async update(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(editDoctorSchema)) body: z.infer<typeof editDoctorSchema>
  ) {
    await mustReachDoctor(ctx, id);
    unwrap(await Writes.updateDoctorFromForm(ctx.clinic.id, ctx.branchIds, id, body));
  }

  @Patch(":id")
  async setActive(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(activeSchema)) body: z.infer<typeof activeSchema>
  ) {
    await mustOwnDoctor(ctx, id, "إيقافه");
    unwrap(await Doctors.setDoctorActive(id, body.isActive));
  }

  @Delete(":id")
  async remove(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await mustOwnDoctor(ctx, id, "حذفه");
    unwrap(await Doctors.deleteDoctor(id));
  }
}

export async function mustReachDoctor(ctx: ClinicContext, id: string) {
  mustFind(await Scope.doctorInScope(id, ctx.clinic.id, ctx.branchIds), "الطبيب غير موجود");
}

/** For what takes effect in every branch: refused if the doctor also works in one that
 *  isn't the member's. */
async function mustOwnDoctor(ctx: ClinicContext, id: string, action: string) {
  await mustReachDoctor(ctx, id);
  if (await Scope.doctorOnlyInScope(id, ctx.branchIds)) return;
  throw new ForbiddenException(`هذا الطبيب يعمل في فروع أخرى — يستطيع مدير العيادة فقط ${action}`);
}
