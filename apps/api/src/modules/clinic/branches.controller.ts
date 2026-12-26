import { Body, Controller, Delete, Get, Patch, Post, Put } from "@nestjs/common";
import type { z } from "zod";
import { can, type ClinicContext } from "@clinica/core/lib/auth-context";
import type { BranchScope } from "@clinica/core/lib/branch-scope";
import { branchInputSchema } from "@clinica/core/lib/validations/admin";
import * as Admin from "@clinica/core/server/screens/admin";
import * as Branches from "@clinica/core/server/services/branches";
import { branchInScope } from "@clinica/core/server/services/branchScope";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { mustFind, unwrap } from "../../core/http/result";
import { activeSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

/** Which branches there are is the clinic's structure and needs `clinic`. With `branches`
 *  a member only edits the details of their own. */
@Controller("branches")
@RequirePermission("clinic")
export class BranchesController {
  @Get()
  @RequirePermission("clinic", "branches")
  list(@Ctx() ctx: ClinicContext) {
    return Admin.branchesPage(ctx);
  }

  @Post()
  async create(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(branchInputSchema)) body: z.infer<typeof branchInputSchema>
  ) {
    return unwrap(await Branches.createBranch({ ...body, clinicId: ctx.clinic.id }));
  }

  @Put(":id")
  @RequirePermission("clinic", "branches")
  async update(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(branchInputSchema)) body: z.infer<typeof branchInputSchema>
  ) {
    await this.mustReach(ctx, id, can(ctx, "clinic") ? null : ctx.branchIds);
    unwrap(await Branches.updateBranch({ ...body, branchId: id, clinicId: ctx.clinic.id }));
  }

  @Patch(":id")
  async setActive(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(activeSchema)) body: z.infer<typeof activeSchema>
  ) {
    await this.mustReach(ctx, id);
    unwrap(await Branches.setBranchActive(id, body.isActive));
  }

  @Put(":id/main")
  async setMain(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await this.mustReach(ctx, id);
    unwrap(await Branches.setMainBranch(ctx.clinic.id, id));
  }

  @Delete(":id")
  async remove(@Ctx() ctx: ClinicContext, @Id() id: string) {
    await this.mustReach(ctx, id);
    unwrap(await Branches.deleteBranch(id));
  }

  private async mustReach(ctx: ClinicContext, id: string, scope: BranchScope = null) {
    mustFind(await branchInScope(id, ctx.clinic.id, scope), "الفرع غير موجود");
  }
}
