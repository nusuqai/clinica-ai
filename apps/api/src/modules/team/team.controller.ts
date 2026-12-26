import { Body, Controller, Delete, Get, HttpCode, Post, Put } from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import * as Admin from "@clinica/core/server/screens/admin";
import * as Team from "@clinica/core/server/services/team";
import { ClinicMember, Ctx } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

const INVALID = "بيانات غير صالحة";

// Lengths and the like are the service's to check; this is only the shape.
const roleSchema = z.object({
  name: z.string(INVALID),
  description: z.string(INVALID).nullish(),
  permissions: z.array(z.string(INVALID), INVALID),
});

/** "admin": another clinic admin. Anything else is the id of a custom role. */
const assignment = z
  .union([z.literal("admin"), z.guid()], "الدور المحدد غير موجود")
  .transform((v): Team.TeamAssignment =>
    v === "admin" ? { kind: "admin" } : { kind: "role", roleId: v }
  );
const branches = z
  .object({
    allBranches: z.boolean(INVALID),
    branchIds: z.array(z.guid("أحد الفروع المحددة غير موجود"), INVALID).default([]),
  })
  .transform((v): Team.BranchSelection =>
    v.allBranches ? { all: true } : { all: false, branchIds: v.branchIds }
  );

const inviteSchema = z.object({
  email: z.string(INVALID),
  fullName: z.string(INVALID),
  assignment,
  branches: branches.optional(),
});
const assignmentSchema = z.object({ assignment });

/** Clinic admins only. There is no permission for it, so that staff can never give
 *  themselves access. */
@Controller("team")
@ClinicMember("ADMIN")
export class TeamController {
  /** The members, the roles, and the branches a member can be limited to. */
  @Get()
  team(@Ctx() ctx: ClinicContext) {
    return Admin.teamPage(ctx.clinic.id);
  }

  @Post("roles")
  async createRole(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(roleSchema)) body: z.infer<typeof roleSchema>
  ) {
    return unwrap(await Team.createRole(ctx.clinic.id, body));
  }

  @Put("roles/:id")
  async updateRole(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Body(new ZodPipe(roleSchema)) body: z.infer<typeof roleSchema>
  ) {
    unwrap(await Team.updateRole(ctx.clinic.id, id, body));
  }

  @Delete("roles/:id")
  async deleteRole(@Ctx() ctx: ClinicContext, @Id() id: string) {
    unwrap(await Team.deleteRole(ctx.clinic.id, id));
  }

  /** Answers whether the invitation email went out. */
  @Post("members")
  async invite(
    @Ctx() { clinic }: ClinicContext,
    @Body(new ZodPipe(inviteSchema)) body: z.infer<typeof inviteSchema>
  ) {
    return unwrap(await Team.inviteTeamMember({ clinic, ...body }));
  }

  @Post("members/:id/invite")
  @HttpCode(200)
  async resendInvite(@Ctx() { clinic }: ClinicContext, @Id() userId: string) {
    unwrap(await Team.resendTeamInvite({ clinic, userId }));
  }

  @Put("members/:id/role")
  async changeRole(
    @Ctx() ctx: ClinicContext,
    @Id() userId: string,
    @Body(new ZodPipe(assignmentSchema)) body: z.infer<typeof assignmentSchema>
  ) {
    unwrap(await Team.changeTeamMemberRole({ ...actor(ctx), userId, ...body }));
  }

  @Put("members/:id/branches")
  async setBranches(
    @Ctx() ctx: ClinicContext,
    @Id() userId: string,
    @Body(new ZodPipe(branches)) selection: z.infer<typeof branches>
  ) {
    unwrap(await Team.setTeamMemberBranches({ clinicId: ctx.clinic.id, userId, selection }));
  }

  @Delete("members/:id")
  async remove(@Ctx() ctx: ClinicContext, @Id() userId: string) {
    unwrap(await Team.removeTeamMember({ ...actor(ctx), userId }));
  }
}

const actor = (ctx: ClinicContext) => ({ clinicId: ctx.clinic.id, actorId: ctx.user.id });
