"use server";

import { revalidatePath } from "next/cache";
import type { AppointmentTemplatePurpose } from "@prisma/client";
import { api, route, type ApiResult } from "@/lib/api";
import type {
  CustomTemplateInput,
  TemplateBindingInput,
} from "@clinica/core/lib/validations/whatsapp";
import type { AppointmentTemplateBinding } from "@clinica/core/server/services/appointmentTemplates";

// The messages sent by themselves around a visit: apps/api/src/modules/whatsapp.

type Saved = { ok: true } | { ok: false; message: string };
type ForPurpose = { purpose: AppointmentTemplatePurpose };

function saved(res: ApiResult): Saved {
  if (!res.ok) return { ok: false, message: res.error };
  revalidatePath("/admin/whatsapp", "page");
  return { ok: true };
}

/** One for each purpose that is set up. */
export async function getAppointmentTemplateBindingsAction() {
  const res = await api.get<AppointmentTemplateBinding[]>("whatsapp/reminders");
  return res.ok
    ? { ok: true as const, bindings: res.data }
    : { ok: false as const, message: res.error };
}

/** Official numbers: one of the clinic's approved Meta templates. */
export async function saveAppointmentTemplateBindingAction({
  purpose,
  ...input
}: ForPurpose & TemplateBindingInput): Promise<Saved> {
  return saved(await api.put(route`whatsapp/reminders/${purpose}/template`, input));
}

/** WhatsApp Web numbers: the clinic's own text. */
export async function saveCustomAppointmentTemplateAction({
  purpose,
  ...input
}: ForPurpose & CustomTemplateInput): Promise<Saved> {
  return saved(await api.put(route`whatsapp/reminders/${purpose}/text`, input));
}

export async function deleteAppointmentTemplateBindingAction(
  purpose: AppointmentTemplatePurpose
): Promise<Saved> {
  return saved(await api.delete(route`whatsapp/reminders/${purpose}`));
}
