"use server";

import type { StaffEvent } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { api, route, withQuery, type ApiResult } from "@/lib/api";
import type { MessageTemplate } from "@clinica/core/lib/meta/whatsapp";
import type {
  AlertTemplateInput,
  AssistantSettingsInput,
} from "@clinica/core/lib/validations/staff-assistant";
import type { MessagePage } from "@clinica/core/server/services/messages";
import type { MyWhatsappState } from "@clinica/core/server/services/staff/myWhatsapp";

// The team assistant and its alerts: apps/api/src/modules/staff-assistant.

type Result = { ok: true } | { ok: false; error: string };

// ─── My WhatsApp ─────────────────────────────────────────────────────────────

/** Null for someone who isn't on the clinic's team. */
export async function getMyWhatsappStateAction(): Promise<MyWhatsappState | null> {
  const res = await api.get<MyWhatsappState>("team-assistant/my-whatsapp");
  return res.ok ? res.data : null;
}

export async function createMyLinkCodeAction(): Promise<
  { ok: true; code: string; expiresAt: string } | { ok: false; error: string }
> {
  const res = await api.post<{ code: string; expiresAt: string }>(
    "team-assistant/my-whatsapp/code"
  );
  return res.ok ? { ok: true, ...res.data } : { ok: false, error: res.error };
}

export async function unlinkMyWhatsappAction(): Promise<Result> {
  const res = await api.delete("team-assistant/my-whatsapp");
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

// ─── The team's chats (ADMIN) ────────────────────────────────────────────────

/** The page of an assistant chat before `before`; null when it couldn't be read. */
export async function getOlderAssistantMessagesAction(
  chatId: string,
  before: { id: string; createdAt: string }
): Promise<MessagePage | null> {
  const res = await api.get<MessagePage>(
    withQuery(route`team-assistant/chats/${chatId}/messages`, {
      beforeId: before.id,
      beforeAt: before.createdAt,
    })
  );
  return res.ok ? res.data : null;
}

// ─── Settings (ADMIN) ────────────────────────────────────────────────────────

function saved(res: ApiResult): Result {
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath("/admin/assistant", "page");
  return { ok: true };
}

export async function saveAssistantSettingsAction(input: AssistantSettingsInput): Promise<Result> {
  return saved(await api.put("team-assistant/settings", input));
}

export async function setMemberAssistantAction(
  memberId: string,
  enabled: boolean
): Promise<Result> {
  return saved(await api.put(route`team-assistant/members/${memberId}`, { enabled }));
}

export async function unlinkMemberWhatsappAction(memberId: string): Promise<Result> {
  return saved(await api.delete(route`team-assistant/members/${memberId}/whatsapp`));
}

export async function setEventRecipientsAction(
  event: StaffEvent,
  memberIds: string[]
): Promise<Result> {
  return saved(await api.put(route`team-assistant/alerts/${event}/recipients`, { memberIds }));
}

/** The clinic's APPROVED templates (official number), for the alert binding. */
export async function listAlertTemplateChoicesAction() {
  const res = await api.get<MessageTemplate[]>("whatsapp/templates");
  return res.ok
    ? { ok: true as const, templates: res.data.filter((t) => t.status === "APPROVED") }
    : { ok: false as const, error: res.error };
}

/** Null takes the template off. */
export async function saveAlertTemplateAction(input: AlertTemplateInput | null): Promise<Result> {
  const path = "team-assistant/alert-template";
  return saved(input ? await api.put(path, input) : await api.delete(path));
}
