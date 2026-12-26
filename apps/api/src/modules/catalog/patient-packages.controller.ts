import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Post,
  Query,
} from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import {
  adjustBalanceSchema,
  cancelPackageSchema,
  extendPackageSchema,
  sellPackageSchema,
} from "@clinica/core/lib/validations/catalog";
import * as Packages from "@clinica/core/server/services/packages";
import { isClinicPatient } from "@clinica/core/server/services/users";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

const quoteSchema = z.object({
  packageId: z.guid("الباقة غير موجودة"),
  branchId: z.guid("الفرع غير موجود"),
});

/** The packages patients own. Changes answer with whose it is: `{ patientId }`. */
@Controller("patient-packages")
@RequirePermission("patient_packages")
export class PatientPackagesController {
  /** What a package costs in a branch today, with the offer that applies. */
  @Get("quote")
  async quote(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(quoteSchema)) query: z.infer<typeof quoteSchema>
  ) {
    if (!worksIn(ctx, query.branchId)) throw new NotFoundException("الفرع غير موجود");
    return unwrap(await Packages.quotePackage(ctx.clinic.id, query.packageId, query.branchId));
  }

  @Post()
  async sell(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(sellPackageSchema)) body: z.infer<typeof sellPackageSchema>
  ) {
    const { patientId, packageId, branchId, paid, note } = body;
    if (!worksIn(ctx, branchId)) throw new ForbiddenException("يمكنك بيع الباقات في فروعك فقط");
    if (!(await isClinicPatient(patientId, ctx.clinic.id))) {
      throw new NotFoundException("المريض غير موجود");
    }
    unwrap(
      await Packages.purchasePackage({
        clinicId: ctx.clinic.id,
        patientId,
        packageId,
        branchId,
        soldById: ctx.user.id,
        paid,
        note,
      })
    );
    return { patientId };
  }

  @Post(":id/confirm-payment")
  @HttpCode(200)
  async confirmPayment(@Ctx() ctx: ClinicContext, @Id() id: string) {
    const { clinic, branchIds, user } = ctx;
    return unwrap(await Packages.confirmPackagePayment(clinic.id, branchIds, user.id, id));
  }

  @Post("adjust")
  @HttpCode(200)
  async adjust(
    @Ctx() { clinic, branchIds, user }: ClinicContext,
    @Body(new ZodPipe(adjustBalanceSchema)) body: z.infer<typeof adjustBalanceSchema>
  ) {
    return unwrap(await Packages.adjustBalance(clinic.id, branchIds, user.id, body));
  }

  @Post("extend")
  @HttpCode(200)
  async extend(
    @Ctx() { clinic, branchIds, user }: ClinicContext,
    @Body(new ZodPipe(extendPackageSchema)) body: z.infer<typeof extendPackageSchema>
  ) {
    return unwrap(await Packages.extendPackage(clinic.id, branchIds, user.id, body));
  }

  @Post("cancel")
  @HttpCode(200)
  async cancel(
    @Ctx() { clinic, branchIds, user }: ClinicContext,
    @Body(new ZodPipe(cancelPackageSchema)) body: z.infer<typeof cancelPackageSchema>
  ) {
    return unwrap(await Packages.cancelPatientPackage(clinic.id, branchIds, user.id, body));
  }
}

const worksIn = (ctx: ClinicContext, branchId: string) =>
  ctx.branchIds === null || ctx.branchIds.includes(branchId);
