import { Controller, Get, Query } from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { pageRequest } from "@clinica/core/lib/pagination";
import { listKnowledgeDocsPage } from "@clinica/core/server/services/knowledge";
import { Ctx, RequirePermission } from "../auth/access.decorators";
import { pageSchema } from "../../core/http/schemas";
import { ZodPipe } from "../../core/http/zod.pipe";

const querySchema = pageSchema.extend({
  query: z.string("بيانات غير صالحة").optional(),
  status: z.string("بيانات غير صالحة").optional(),
});

/** What the assistant knows about the clinic. Read-only: the platform team writes it. */
@Controller("knowledge")
@RequirePermission("agent")
export class KnowledgeController {
  @Get()
  list(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(querySchema)) { page, ...filters }: z.infer<typeof querySchema>
  ) {
    return listKnowledgeDocsPage(ctx.clinic.id, filters, pageRequest(page));
  }
}
