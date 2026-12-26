import { Body, Controller, Get, HttpCode, Post, Query, Req } from "@nestjs/common";
import { ClinicRequestStatus } from "@prisma/client";
import { z } from "zod";
import type { CurrentUser } from "@clinica/core/lib/auth-context";
import { pageRequest } from "@clinica/core/lib/pagination";
import { clinicRequestSchema } from "@clinica/core/lib/validations/public";
import * as Clinics from "@clinica/core/server/services/platformClinics";
import { PlatformAdmin, Public, User } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { clientIp, type ApiRequest } from "../../core/http/request";
import { unwrap } from "../../core/http/result";
import { pageSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const querySchema = pageSchema.extend({
  // From the address bar: an unknown one is no filter.
  status: z.enum(ClinicRequestStatus).optional().catch(undefined),
});

/** Requests for a new clinic. Approving one is creating its clinic (ClinicsController). */
@Controller()
@PlatformAdmin()
export class ClinicRequestsController {
  /** The form on the main site. */
  @Post("clinic-requests")
  @Public()
  async submit(
    @Req() req: ApiRequest,
    @Body(new ZodPipe(clinicRequestSchema)) body: z.infer<typeof clinicRequestSchema>
  ) {
    unwrap(await Clinics.submitClinicRequest(clientIp(req), body));
  }

  @Get("platform/clinic-requests")
  list(@Query(new ZodPipe(querySchema)) { page, status }: z.infer<typeof querySchema>) {
    return Clinics.clinicRequestsPage(status, pageRequest(page));
  }

  @Post("platform/clinic-requests/:id/reject")
  @HttpCode(200)
  async reject(@User() user: CurrentUser, @Id() id: string) {
    unwrap(await Clinics.rejectClinicRequest(id, user.id));
  }
}
