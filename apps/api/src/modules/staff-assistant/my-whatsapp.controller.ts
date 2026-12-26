import { Controller, Delete, ForbiddenException, Get, HttpCode, Post } from "@nestjs/common";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { loadStaffMember } from "@clinica/core/server/services/staff/access";
import {
  createLinkCode,
  formatLinkCode,
  unlinkMemberWhatsapp,
} from "@clinica/core/server/services/staff/link";
import { getMyWhatsapp } from "@clinica/core/server/services/staff/myWhatsapp";
import { ClinicMember, Ctx } from "../auth/access.decorators";

/** A team member's own WhatsApp, linked by sending a code from it to the clinic. */
@Controller("team-assistant/my-whatsapp")
@ClinicMember("ADMIN", "STAFF", "DOCTOR")
export class MyWhatsappController {
  @Get()
  async state(@Ctx() ctx: ClinicContext) {
    return getMyWhatsapp(ctx.clinic.id, ctx.user.id, await ownMemberId(ctx));
  }

  /** A new code, in place of any earlier one. The current link works until it is used. */
  @Post("code")
  @HttpCode(200)
  async createCode(@Ctx() ctx: ClinicContext) {
    const { code, expiresAt } = await createLinkCode(ctx.clinic.id, await ownMemberId(ctx));
    return { code: formatLinkCode(code), expiresAt: expiresAt.toISOString() };
  }

  @Delete()
  async unlink(@Ctx() ctx: ClinicContext) {
    await unlinkMemberWhatsapp(ctx.clinic.id, await ownMemberId(ctx));
  }
}

/** A platform admin looking after the clinic isn't on its team: nothing to link. */
async function ownMemberId(ctx: ClinicContext): Promise<string> {
  const member = ctx.viaPlatformAdmin ? null : await loadStaffMember(ctx.clinic.id, ctx.user.id);
  if (!member) throw new ForbiddenException("غير مصرح");
  return member.actor.memberId;
}
