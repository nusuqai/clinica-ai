import { Controller, Get, Query } from "@nestjs/common";
import { z } from "zod";
import { parseAiRange } from "@clinica/core/lib/platform/ai-range";
import { getAiAnalytics } from "@clinica/core/server/services/platformAiAnalytics";
import { getPlatformWhatsappOverview } from "@clinica/core/server/services/whatsappOverview";
import { PlatformAdmin } from "../auth/access.decorators";
import { Target, type TargetClinic } from "../auth/target-clinic";
import { ZodPipe } from "../../core/http/zod.pipe";

const text = z.string("بيانات غير صالحة").optional();
/** A range that makes no sense is the last 30 days: see parseAiRange. */
const rangeSchema = z.object({ range: text, from: text, to: text });
type Range = z.infer<typeof rangeSchema>;

/** The platform's reports, over every clinic or one. */
@Controller("platform")
@PlatformAdmin()
export class OverviewController {
  /** What the AI agent used, in units and in money. */
  @Get("ai")
  ai(@Query(new ZodPipe(rangeSchema)) range: Range) {
    return getAiAnalytics(parseAiRange(range));
  }

  @Get("clinics/:clinicId/ai")
  clinicAi(@Target() { clinicId }: TargetClinic, @Query(new ZodPipe(rangeSchema)) range: Range) {
    return getAiAnalytics(parseAiRange(range), clinicId);
  }

  /** The numbers of every active clinic. */
  @Get("whatsapp")
  whatsapp() {
    return getPlatformWhatsappOverview();
  }
}
