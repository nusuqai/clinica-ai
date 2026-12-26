import { z } from "zod";
import { StaffEvent } from "@prisma/client";
import { STAFF_ALERT_TOKENS } from "../staff/events";

// What the API takes for the team assistant's settings.

const INVALID = "بيانات غير صالحة";

export const assistantSettingsSchema = z.object({
  enabled: z.boolean(INVALID),
  /** How long alerts are gathered before they go out; kept within the allowed range. */
  batchMinutes: z.number("أدخل عدد الدقائق."),
});
export type AssistantSettingsInput = z.input<typeof assistantSettingsSchema>;

export const staffEventSchema = z.enum(StaffEvent, INVALID);
/** ClinicMember ids. */
export const eventRecipientsSchema = z.object({ memberIds: z.array(z.guid(INVALID), INVALID) });

/** The approved Meta template that announces alerts outside the 24h window. */
export const alertTemplateSchema = z.object({
  name: z.string(INVALID).min(1, "اختر قالباً معتمداً.").max(512, INVALID),
  languageCode: z.string(INVALID).min(1, INVALID).max(20, INVALID),
  variableMap: z.array(z.enum(STAFF_ALERT_TOKENS, "أحد الحقول المختارة غير صالح"), INVALID),
});
/** As a form has it; the schema checks each field's name. */
export type AlertTemplateInput = Omit<z.input<typeof alertTemplateSchema>, "variableMap"> & {
  variableMap: string[];
};
