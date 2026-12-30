import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import {
  categorySchema,
  doctorServicesInputSchema,
  packageInputSchema,
  serviceInputSchema,
} from "@clinica/core/lib/validations/catalog";
import * as Admin from "@clinica/core/server/screens/admin";
import { doctorInScope } from "@clinica/core/server/services/branchScope";
import * as Catalog from "@clinica/core/server/services/catalog";
import * as Packages from "@clinica/core/server/services/packages";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { activeSchema, branchSchema, type BranchQuery } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const categoryPatchSchema = z.object({
  name: categorySchema.shape.name.optional(),
  isActive: z.boolean("بيانات غير صالحة").optional(),
});
const orderSchema = z.object({ ids: z.array(z.guid("بيانات غير صالحة"), "بيانات غير صالحة") });
const templateSchema = z.object({ key: z.string("بيانات غير صالحة") });

/** The clinic's services, their categories, and the packages it sells. What a member
 *  limited to some branches may change is decided by the services themselves. */
@Controller("catalog")
@RequirePermission("services")
export class CatalogController {
  /** The services with their categories, and who can provide them where. */
  @Get()
  services(@Ctx() ctx: ClinicContext, @Query(new ZodPipe(branchSchema)) { branch }: BranchQuery) {
    return Admin.servicesPage(ctx, branch);
  }

  @Get("packages")
  packages(@Ctx() ctx: ClinicContext, @Query(new ZodPipe(branchSchema)) { branch }: BranchQuery) {
    return Admin.packagesPage(ctx, branch);
  }

  // ─── Categories: shared by every branch ─────────────────────────────────────

  @Post("categories")
  async createCategory(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(categorySchema)) body: z.infer<typeof categorySchema>
  ) {
    return unwrap(await Catalog.createCategory(clinicWide(ctx), body.name));
  }

  /** Before `:id`, or "order" would be taken for one. */
  @Put("categories/order")
  async reorderCategories(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(orderSchema)) body: z.infer<typeof orderSchema>
  ) {
    unwrap(await Catalog.reorderCategories(clinicWide(ctx), body.ids));
  }

  @Patch("categories/:id")
  async updateCategory(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(categoryPatchSchema)) body: z.infer<typeof categoryPatchSchema>
  ) {
    unwrap(await Catalog.updateCategory(clinicWide(ctx), id, body));
  }

  @Delete("categories/:id")
  async deleteCategory(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Catalog.deleteCategory(clinicWide(ctx), id));
  }

  /** Fills the catalog from a ready-made one for the clinic's type. */
  @Post("template")
  @HttpCode(200)
  async applyTemplate(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(templateSchema)) body: z.infer<typeof templateSchema>
  ) {
    return unwrap(await Catalog.applyCatalogTemplate(clinicWide(ctx), body.key));
  }

  // ─── Services ───────────────────────────────────────────────────────────────

  @Post("services")
  async createService(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(serviceInputSchema)) body: z.infer<typeof serviceInputSchema>
  ) {
    return unwrap(await Catalog.createService(ctx.clinic.id, ctx.branchIds, body));
  }

  @Put("services/:id")
  async updateService(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(serviceInputSchema)) body: z.infer<typeof serviceInputSchema>
  ) {
    unwrap(await Catalog.updateService(ctx.clinic.id, ctx.branchIds, id, body));
  }

  @Patch("services/:id")
  async setServiceActive(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(activeSchema)) body: z.infer<typeof activeSchema>
  ) {
    unwrap(await Catalog.setServiceActive(ctx.clinic.id, ctx.branchIds, id, body.isActive));
  }

  @Delete("services/:id")
  async deleteService(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Catalog.deleteService(ctx.clinic.id, ctx.branchIds, id));
  }

  /** What a practitioner provides; also edited from their own page. */
  @Put("doctors/:id/services")
  @RequirePermission("doctors", "services")
  async setDoctorServices(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(doctorServicesInputSchema)) body: z.infer<typeof doctorServicesInputSchema>
  ) {
    if (!(await doctorInScope(id, ctx.clinic.id, ctx.branchIds))) {
      throw new NotFoundException("الطبيب غير موجود");
    }
    unwrap(await Catalog.setDoctorServices(ctx.clinic.id, ctx.branchIds, id, body));
  }

  // ─── Packages on sale (the ones patients own: patient-packages) ─────────────

  @Post("packages")
  async createPackage(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(packageInputSchema)) body: z.infer<typeof packageInputSchema>
  ) {
    return unwrap(await Packages.createPackage(ctx.clinic.id, ctx.branchIds, body));
  }

  @Put("packages/:id")
  async updatePackage(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(packageInputSchema)) body: z.infer<typeof packageInputSchema>
  ) {
    unwrap(await Packages.updatePackage(ctx.clinic.id, ctx.branchIds, id, body));
  }

  @Patch("packages/:id")
  async setPackageActive(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(activeSchema)) body: z.infer<typeof activeSchema>
  ) {
    unwrap(await Packages.setPackageActive(ctx.clinic.id, ctx.branchIds, id, body.isActive));
  }

  @Delete("packages/:id")
  async deletePackage(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Packages.deletePackage(ctx.clinic.id, ctx.branchIds, id));
  }
}

/** The clinic, for changes that touch every branch. */
function clinicWide(ctx: ClinicContext): string {
  if (ctx.branchIds !== null) {
    throw new ForbiddenException("التصنيفات مشتركة بين كل الفروع، ويعدّلها من يدير كل الفروع فقط");
  }
  return ctx.clinic.id;
}
