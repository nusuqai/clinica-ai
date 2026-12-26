import "#server-only";
import type { AppointmentTemplatePurpose } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "../../lib/prisma";
import { CUSTOM_TEMPLATE_NAME } from "../../lib/appointment-templates";
import { listMessageTemplates, type MessageTemplate } from "../../lib/meta/whatsapp";
import { getClinicWhatsappCredentials } from "../../lib/meta/whatsapp-config";
import { getClinicWhatsappProviders } from "../../lib/whatsapp/transport";
import type { customTemplateSchema, templateBindingSchema } from "../../lib/validations/whatsapp";
import { err, missing, ok, type Refused, type Result } from "./_result";

/**
 * The messages a clinic sends by itself around a visit (ClinicAppointmentTemplate), at
 * most one per purpose. The automation sweep sends nothing for a purpose without an
 * enabled one, and trusts what is saved here.
 *
 * On an official (Meta) number a purpose is bound to one of the clinic's APPROVED
 * templates, with the field that fills each `{{n}}`. On WhatsApp Web there is nothing to
 * approve: the clinic writes the text itself.
 */

export interface AppointmentTemplateBinding {
  purpose: AppointmentTemplatePurpose;
  templateName: string;
  languageCode: string;
  variableMap: string[];
  /** Meta's text when it was bound, or the clinic's own. */
  bodyText: string;
  enabled: boolean;
  leadMinutes: number;
  delayMinutes: number;
  updatedAt: string;
}

/** The templates on the clinic's Meta account; `missing` without an official number. */
export async function clinicMessageTemplates(
  clinicId: string
): Promise<Result<MessageTemplate[]> | Refused> {
  const account = await getClinicWhatsappCredentials(clinicId);
  if (!account) return missing("لم يتم إعداد واتساب الرسمي لهذه العيادة بعد.");
  try {
    return ok(await listMessageTemplates(account.accessToken, account.wabaId));
  } catch (e) {
    console.error("Failed to list templates:", e);
    return err(e instanceof Error ? e.message : "تعذّر تحميل القوالب.");
  }
}

export async function appointmentTemplateBindings(
  clinicId: string
): Promise<AppointmentTemplateBinding[]> {
  const rows = await prisma.clinicAppointmentTemplate.findMany({
    where: { clinicId },
    select: {
      purpose: true,
      templateName: true,
      languageCode: true,
      variableMap: true,
      bodyText: true,
      enabled: true,
      leadMinutes: true,
      delayMinutes: true,
      updatedAt: true,
    },
  });
  return rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }));
}

export async function bindTemplate(
  clinicId: string,
  purpose: AppointmentTemplatePurpose,
  input: z.output<typeof templateBindingSchema>
): Promise<Result | Refused> {
  const templates = await clinicMessageTemplates(clinicId);
  if (!templates.ok) return templates;
  const template = templates.data.find(
    (t) => t.name === input.templateName && t.language === input.languageCode
  );
  if (!template) return err("القالب غير موجود");
  if (template.status !== "APPROVED") return err("القالب ليس معتمداً بعد");
  if (template.variableCount !== input.variableMap.length) {
    return err(
      `القالب يحتوي على ${template.variableCount} متغيّراً، لكن تم ربط ${input.variableMap.length}`
    );
  }
  // The text is kept so the inbox can show the exact message without asking Meta.
  const { bodyText, headerText, footerText } = template;
  await save(clinicId, purpose, { ...input, bodyText, headerText, footerText });
  return ok(undefined);
}

export async function saveCustomTemplate(
  clinicId: string,
  purpose: AppointmentTemplatePurpose,
  input: z.output<typeof customTemplateSchema>
): Promise<Result | Refused> {
  // Outside the 24h window an official number only delivers approved templates, so the
  // clinic's own text needs a WhatsApp Web number to go out from.
  if (!(await getClinicWhatsappProviders(clinicId)).includes("EVOLUTION")) {
    return missing("اربط رقم واتساب ويب أولاً لإرسال نص تكتبه بنفسك.");
  }
  await save(clinicId, purpose, {
    ...input,
    templateName: CUSTOM_TEMPLATE_NAME,
    languageCode: "ar",
    variableMap: [],
    headerText: "",
    footerText: "",
  });
  return ok(undefined);
}

type Saved = z.output<typeof templateBindingSchema> &
  Pick<MessageTemplate, "bodyText" | "headerText" | "footerText">;

async function save(clinicId: string, purpose: AppointmentTemplatePurpose, data: Saved) {
  await prisma.clinicAppointmentTemplate.upsert({
    where: { clinicId_purpose: { clinicId, purpose } },
    create: { clinicId, purpose, ...data },
    update: data,
  });
}

/** Turns the message off for good. */
export async function removeAppointmentTemplate(
  clinicId: string,
  purpose: AppointmentTemplatePurpose
): Promise<void> {
  await prisma.clinicAppointmentTemplate.deleteMany({ where: { clinicId, purpose } });
}
