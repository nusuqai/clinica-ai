import { Body, Controller, Get, Header, Put, Query, StreamableFile } from "@nestjs/common";
import type { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { exportFiltersSchema } from "@clinica/core/lib/exports/filters";
import {
  exportPatientQuerySchema,
  reportScheduleSchema,
} from "@clinica/core/lib/validations/exports";
import * as Admin from "@clinica/core/server/screens/admin";
import { accessFor, buildExportFile } from "@clinica/core/server/services/exports/delivery";
import {
  saveReportSchedule,
  searchExportPatients,
} from "@clinica/core/server/services/exports/settings";
import { XLSX_MIME } from "@clinica/core/server/services/exports/workbook";
import { ClinicMember, Ctx, RequirePermission } from "../auth/access.decorators";
import { unwrap } from "../../core/http/result";
import { ZodPipe } from "../../core/http/zod.pipe";

/** The patient-data Excel file: docs/data-export.md. */
@Controller("exports")
@RequirePermission("reports")
export class ExportsController {
  /** The file itself, built for each request and never stored. The browser downloads it.
   *  Members get their own branches, and the medical sheets only with `medical_records`. */
  @Get()
  @Header("Cache-Control", "no-store")
  async download(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(exportFiltersSchema)) filters: z.infer<typeof exportFiltersSchema>
  ) {
    const { bytes, fileName } = await buildExportFile(ctx.clinic.id, filters, accessFor(ctx));
    return new StreamableFile(bytes, {
      type: XLSX_MIME,
      disposition: `attachment; filename="report.xlsx"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    });
  }

  /** The export page: what it can filter by, and for admins the daily report's settings. */
  @Get("options")
  options(@Ctx() ctx: ClinicContext) {
    return Admin.exportPage(ctx);
  }

  /** For the patient filter. */
  @Get("patients")
  patients(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(exportPatientQuerySchema))
    { query }: z.infer<typeof exportPatientQuerySchema>
  ) {
    return searchExportPatients(ctx.clinic.id, query);
  }

  /** The file sent to the team every day over WhatsApp. */
  @Put("schedule")
  @ClinicMember("ADMIN")
  async saveSchedule(
    @Ctx() ctx: ClinicContext,
    @Body(new ZodPipe(reportScheduleSchema)) body: z.infer<typeof reportScheduleSchema>
  ) {
    unwrap(await saveReportSchedule(ctx.clinic.id, body));
  }
}
