import { Controller, Get, NotFoundException, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { z } from "zod";
import { pageRequest } from "@clinica/core/lib/pagination";
import * as Screens from "@clinica/core/server/screens/site";
import * as Site from "@clinica/core/server/services/publicSite";
import { Id } from "../../core/http/id.param";
import { hostClinic } from "../../core/http/request";
import { pageSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";
import { Public } from "../auth/access.decorators";

const DOCTORS_PER_PAGE = 12;
const INVALID = "بيانات غير صالحة";

const doctorsSchema = pageSchema.extend({
  query: z.string(INVALID).max(200, INVALID).optional(),
  specialtyId: z.guid(INVALID).optional(),
});

/** The clinic's website, open to everyone. The clinic is the one whose address was visited. */
@Controller("site")
@Public()
export class SiteController {
  /** The home page. On the main site there is no clinic: see `platform`. */
  @Get()
  async home(@Req() req: Request) {
    return Screens.clinicHome(await visitedClinic(req));
  }

  @Get("platform")
  platform() {
    return Screens.platformHome();
  }

  @Get("doctors")
  async doctors(
    @Req() req: Request,
    @Query(new ZodPipe(doctorsSchema)) { page, ...filters }: z.infer<typeof doctorsSchema>
  ) {
    return Site.listPublicDoctors(
      (await visitedClinic(req)).id,
      filters,
      pageRequest(page, DOCTORS_PER_PAGE)
    );
  }

  /** Who provides a service. */
  @Get("services/:id/providers")
  async providers(@Req() req: Request, @Id() id: string) {
    return Site.listPublicProviders((await visitedClinic(req)).id, id);
  }
}

async function visitedClinic(req: Request) {
  const clinic = await hostClinic(req);
  if (!clinic) throw new NotFoundException("العيادة غير موجودة");
  return clinic;
}
