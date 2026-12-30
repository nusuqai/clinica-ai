import { Body, Controller, Get, HttpCode, Patch, Post, Put, Query } from "@nestjs/common";
import { z } from "zod";
import type { CurrentUser } from "@clinica/core/lib/auth-context";
import { pageRequest } from "@clinica/core/lib/pagination";
import * as schemas from "@clinica/core/lib/validations/platform";
import * as Screens from "@clinica/core/server/screens/platform";
import { setClinicKind } from "@clinica/core/server/services/clinic-kind";
import { saveClinicAiProfile } from "@clinica/core/server/services/clinicAiProfile";
import * as Clinics from "@clinica/core/server/services/platformClinics";
import { createMemberWithPassword } from "@clinica/core/server/services/team";
import { PlatformAdmin, User } from "../auth/access.decorators";
import { Target, type TargetClinic } from "../auth/target-clinic";
import { unwrap } from "../../core/http/result";
import { pageSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const querySchema = pageSchema.extend({
  query: z.string("بيانات غير صالحة").optional(),
  active: z.string("بيانات غير صالحة").optional(),
});

/** The clinics, as the platform team sets them up. */
@Controller("platform")
@PlatformAdmin()
export class ClinicsController {
  /** The menu's counters. */
  @Get("shell")
  shell() {
    return Screens.platformShell();
  }

  @Get("clinics")
  list(@Query(new ZodPipe(querySchema)) { page, ...filters }: z.infer<typeof querySchema>) {
    return Clinics.clinicsPage(filters, pageRequest(page));
  }

  /** With its first admin, who is emailed an invite. */
  @Post("clinics")
  async create(
    @User() user: CurrentUser,
    @Body(new ZodPipe(schemas.newClinicSchema)) body: z.infer<typeof schemas.newClinicSchema>
  ) {
    return unwrap(await Clinics.createClinic(user.id, body));
  }

  /** Where the browser uploads a logo to, before or after the clinic exists. */
  @Post("clinic-logos/upload")
  @HttpCode(200)
  async startLogoUpload(
    @Body(new ZodPipe(schemas.logoFileSchema)) body: z.infer<typeof schemas.logoFileSchema>
  ) {
    return unwrap(await Clinics.startLogoUpload(body));
  }

  /** The top of a clinic's page. Each tab below it is a route of its own. */
  @Get("clinics/:clinicId")
  async header(@Target() { clinicId }: TargetClinic) {
    return unwrap(await Screens.clinicHeader(clinicId));
  }

  @Get("clinics/:clinicId/info")
  async info(@Target() { clinicId }: TargetClinic) {
    return unwrap(await Screens.clinicInfoTab(clinicId));
  }

  @Patch("clinics/:clinicId")
  async update(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(schemas.clinicPatchSchema)) body: z.infer<typeof schemas.clinicPatchSchema>
  ) {
    await Clinics.updateClinic(clinicId, body);
  }

  /** Only what is shown and how the agent speaks change; the data stays. */
  @Put("clinics/:clinicId/kind")
  async setKind(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(schemas.clinicKindSchema)) { kind }: z.infer<typeof schemas.clinicKindSchema>
  ) {
    unwrap(await setClinicKind(clinicId, kind));
  }

  /** A manager or staff member who can sign in at once with this password. Nothing is
   *  emailed. */
  @Post("clinics/:clinicId/members")
  async addMember(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(schemas.createClinicMemberSchema))
    { kind, roleId, allBranches, branchIds, ...account }: schemas.CreateClinicMemberValues
  ) {
    unwrap(
      await createMemberWithPassword({
        clinicId,
        ...account,
        assignment: kind === "admin" ? { kind } : { kind: "role", roleId },
        branches: allBranches ? { all: true } : { all: false, branchIds },
      })
    );
  }

  /** The clinic's instructions to its AI agent. The clinic never sees them. */
  @Put("clinics/:clinicId/ai-profile")
  async saveAiProfile(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(schemas.clinicAiProfileSchema))
    body: z.infer<typeof schemas.clinicAiProfileSchema>
  ) {
    await saveClinicAiProfile(clinicId, body);
  }
}
