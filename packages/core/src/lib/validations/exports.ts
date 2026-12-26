import { z } from "zod";
import { DataReportCoverage } from "@prisma/client";

// What the API takes around the patient-data export. The export's own filters:
// lib/exports/filters.ts.

const INVALID = "بيانات غير صالحة";

export const exportPatientQuerySchema = z.object({
  query: z
    .string(INVALID)
    .default("")
    .transform((v) => v.slice(0, 100)),
});

export const reportScheduleSchema = z.object({
  enabled: z.boolean(INVALID),
  /** "HH:MM" on the clinic's clock. */
  sendTime: z.string("وقت الإرسال غير صحيح"),
  coverage: z.enum(DataReportCoverage, "اختيار غير صحيح لفترة التقرير"),
  /** ClinicMember ids. */
  recipients: z.array(z.guid(INVALID), INVALID),
});
export type ReportScheduleInput = z.input<typeof reportScheduleSchema>;
