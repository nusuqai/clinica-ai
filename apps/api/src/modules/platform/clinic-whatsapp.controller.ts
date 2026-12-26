import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from "@nestjs/common";
import type { z } from "zod";
import { deleteWhatsappConfig } from "@clinica/core/lib/meta/whatsapp-config";
import * as schemas from "@clinica/core/lib/validations/platform";
import { clinicWhatsappTab } from "@clinica/core/server/screens/platform";
import * as Official from "@clinica/core/server/services/officialWhatsapp";
import { PlatformAdmin } from "../auth/access.decorators";
import { Target, type TargetClinic } from "../auth/target-clinic";
import { NumberRoutes } from "../whatsapp/number-routes";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/** The numbers the clinic also manages itself, for any clinic. */
@Controller("platform/clinics/:clinicId/numbers")
@PlatformAdmin()
export class PlatformNumbersController extends NumberRoutes {
  /** The official number too, and the clinic's branches. */
  @Get()
  list(@Target() { clinicId }: TargetClinic) {
    return clinicWhatsappTab(clinicId);
  }
}

const connectionSchema = schemas.whatsappConnectionSchema(true);

/** A clinic's official (Meta) number and its templates. Only the platform team has the
 *  credentials; no route answers the access token. */
@Controller("platform/clinics/:clinicId/official-whatsapp")
@PlatformAdmin()
export class OfficialWhatsappController {
  /** Answers what to enter on Meta's side: the webhook address and its verify token. */
  @Put()
  async connect(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(connectionSchema)) body: z.infer<typeof connectionSchema>
  ) {
    return unwrap(await Official.connectOfficialNumber(clinicId, body));
  }

  /** Removes the number, with every message that went through it. */
  @Delete()
  async disconnect(@Target() { clinicId }: TargetClinic) {
    await deleteWhatsappConfig(clinicId);
  }

  @Get("templates")
  async templates(@Target() { clinicId }: TargetClinic) {
    return unwrap(await Official.clinicMessageTemplates(clinicId));
  }

  @Post("templates")
  async submitTemplate(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(schemas.createTemplateSchema))
    body: z.infer<typeof schemas.createTemplateSchema>
  ) {
    return { status: unwrap(await Official.submitTemplate(clinicId, body)).status };
  }

  @Delete("templates/:name")
  async removeTemplate(@Target() { clinicId }: TargetClinic, @Param("name") name: string) {
    unwrap(await Official.removeTemplate(clinicId, name));
  }

  /** Tries an approved template on one phone. */
  @Post("templates/send")
  @HttpCode(200)
  async sendTemplate(
    @Target() { clinicId }: TargetClinic,
    @Body(new ZodPipe(schemas.sendNamedTemplateSchema))
    body: z.infer<typeof schemas.sendNamedTemplateSchema>
  ) {
    unwrap(await Official.sendTemplateToPhone(clinicId, body));
  }
}
