import "#server-only";
import { Prisma } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "../../lib/prisma";
import {
  createMessageTemplate,
  deleteMessageTemplate,
  listMessageTemplates,
  sendTemplateMessage,
  type MessageTemplate,
} from "../../lib/meta/whatsapp";
import {
  getClinicWhatsappCredentials,
  saveWhatsappConfig,
  type ClinicWhatsappCredentials,
} from "../../lib/meta/whatsapp-config";
import type {
  createTemplateSchema,
  sendNamedTemplateSchema,
  whatsappConnectionSchema,
} from "../../lib/validations/platform";
import { err, missing, ok, type Refused, type Result } from "./_result";

/**
 * A clinic's official (Meta) WhatsApp number and the message templates on its account.
 * The platform team sets both up; the clinic only picks among the approved templates.
 */

/** Runs a call on the clinic's Meta account. `missing` when it has none; Meta's own reason
 *  when it refuses. */
async function onAccount<T>(
  clinicId: string,
  failure: string,
  run: (account: ClinicWhatsappCredentials) => Promise<T>
): Promise<Result<T> | Refused> {
  const account = await getClinicWhatsappCredentials(clinicId);
  if (!account) return missing("لم يتم إعداد واتساب الرسمي لهذه العيادة بعد.");
  try {
    return ok(await run(account));
  } catch (e) {
    console.error("Meta request failed:", e);
    return err(e instanceof Error ? e.message : failure);
  }
}

export function clinicMessageTemplates(
  clinicId: string
): Promise<Result<MessageTemplate[]> | Refused> {
  return onAccount(clinicId, "تعذّر تحميل القوالب.", (account) =>
    listMessageTemplates(account.accessToken, account.wabaId)
  );
}

/** The template, once sure it can be sent: approved, and every `{{n}}` has a field. */
export async function approvedTemplate(
  clinicId: string,
  chosen: { templateName: string; languageCode: string; variableMap: string[] }
): Promise<Result<MessageTemplate> | Refused> {
  const templates = await clinicMessageTemplates(clinicId);
  if (!templates.ok) return templates;
  const template = templates.data.find(
    (t) => t.name === chosen.templateName && t.language === chosen.languageCode
  );
  if (!template) return err("القالب غير موجود");
  if (template.status !== "APPROVED") return err("القالب ليس معتمداً بعد");
  if (template.variableCount !== chosen.variableMap.length) {
    return err(
      `القالب يحتوي على ${template.variableCount} متغيّراً، لكن تم ربط ${chosen.variableMap.length}`
    );
  }
  return ok(template);
}

/** Sends a new template to Meta for approval. */
export function submitTemplate(
  clinicId: string,
  { examples, buttons, ...template }: z.output<typeof createTemplateSchema>
): Promise<Result<{ id: string; status: string }> | Refused> {
  return onAccount(clinicId, "تعذّر إرسال القالب للمراجعة.", (account) =>
    createMessageTemplate(account.accessToken, account.wabaId, {
      ...template,
      bodyExamples: examples,
      // Only the field each type uses.
      buttons: buttons.map(({ type, text, url, phoneNumber }) => ({
        type,
        text,
        ...(type === "URL" && { url }),
        ...(type === "PHONE_NUMBER" && { phoneNumber }),
      })),
    })
  );
}

/** Deletes a template from Meta, in all its languages. */
export function removeTemplate(clinicId: string, name: string): Promise<Result | Refused> {
  return onAccount(clinicId, "تعذّر حذف القالب.", (account) =>
    deleteMessageTemplate(account.accessToken, account.wabaId, name)
  );
}

/** Sends a template to any phone. One-off: it isn't written into a conversation. */
export function sendTemplateToPhone(
  clinicId: string,
  { phone, name, language, variables }: z.output<typeof sendNamedTemplateSchema>
): Promise<Result<string | null> | Refused> {
  return onAccount(clinicId, "تعذّر إرسال القالب.", (account) =>
    sendTemplateMessage(phone, { name, languageCode: language, variables }, account)
  );
}

/** Connects the number, or changes it. A blank token keeps the saved one. */
export async function connectOfficialNumber(
  clinicId: string,
  input: z.output<ReturnType<typeof whatsappConnectionSchema>>
): Promise<Result<{ webhookToken: string; verifyToken: string }>> {
  if (!input.accessToken) {
    const saved = await prisma.whatsappConfig.count({
      where: { clinicId, provider: "META_CLOUD" },
    });
    if (!saved) return err("أدخل رمز الوصول (Access Token).");
  }
  try {
    return ok(await saveWhatsappConfig(clinicId, input));
  } catch (e) {
    // A phone number id belongs to one clinic: say how to fix it.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return err("رقم الواتساب هذا مربوط بعيادة أخرى. افصله من تلك العيادة أولًا ثم أعد المحاولة.");
    }
    throw e;
  }
}
