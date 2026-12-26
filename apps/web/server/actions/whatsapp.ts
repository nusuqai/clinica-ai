"use server";

import { revalidatePath } from "next/cache";
import { api, route, type ApiResult } from "@/lib/api";
import type { MessageTemplate } from "@clinica/core/lib/meta/whatsapp";
import type { NumberRemovalImpact } from "@clinica/core/lib/meta/whatsapp-config";
import type {
  DeleteNumberResult,
  EvolutionDisconnectResult,
  EvolutionStartResult,
  EvolutionStatusResult,
  EvolutionSyncResult,
  RemovalImpactResult,
  SetBranchResult,
  SetPrimaryResult,
} from "@clinica/core/server/services/evolutionConnection";

// The clinic's own WhatsApp numbers and its Meta templates: apps/api/src/modules/whatsapp.
// The platform console has its own twins of these (platformWhatsapp.ts), and both feed the
// same cards, so the answers keep the shapes of evolutionConnection.ts.

type Answer<R> = Omit<Extract<R, { ok: true }>, "ok">;

/** `not_configured`: the number is gone, or the clinic has no such account. */
function failed(res: Extract<ApiResult, { ok: false }>) {
  const reason = res.status === 404 ? ("not_configured" as const) : ("error" as const);
  return { ok: false as const, reason, message: res.error };
}

/** Refreshes the numbers page once a number changed. */
function changed<T>(res: ApiResult<T>): ApiResult<T> {
  if (res.ok) revalidatePath("/admin/whatsapp/configuration");
  return res;
}

export async function listTemplatesAction() {
  const res = await api.get<MessageTemplate[]>("whatsapp/templates");
  return res.ok ? { ok: true as const, templates: res.data } : failed(res);
}

/** Links a phone: `configId` null attaches a new number, else re-links that one. */
export async function startEvolutionAction(
  configId: string | null,
  phone?: string,
  /** New numbers: the branch it belongs to (null = clinic-level). */
  branchId?: string | null
): Promise<EvolutionStartResult> {
  const res = changed(
    configId
      ? await api.post<Answer<EvolutionStartResult>>(route`whatsapp/numbers/${configId}/link`, {
          phone,
        })
      : await api.post<Answer<EvolutionStartResult>>("whatsapp/numbers", { phone, branchId })
  );
  return res.ok ? { ok: true, ...res.data } : failed(res);
}

export async function getEvolutionStatusAction(configId: string): Promise<EvolutionStatusResult> {
  const res = await api.get<Answer<EvolutionStatusResult>>(
    route`whatsapp/numbers/${configId}/status`
  );
  return res.ok ? { ok: true, ...res.data } : failed(res);
}

export async function syncEvolutionHistoryAction(
  configId: string,
  mode: "fresh" | "resume"
): Promise<EvolutionSyncResult> {
  const res = await api.post<Answer<EvolutionSyncResult>>(
    route`whatsapp/numbers/${configId}/history-sync`,
    { mode }
  );
  return res.ok ? { ok: true, ...res.data } : failed(res);
}

export async function stopEvolutionHistoryAction(configId: string): Promise<EvolutionSyncResult> {
  const res = await api.delete<Answer<EvolutionSyncResult>>(
    route`whatsapp/numbers/${configId}/history-sync`
  );
  return res.ok ? { ok: true, ...res.data } : failed(res);
}

/** Logs the phone out; its conversations stay in the inbox. */
export async function disconnectEvolutionAction(
  configId: string
): Promise<EvolutionDisconnectResult> {
  const res = changed(
    await api.post<Answer<EvolutionDisconnectResult>>(
      route`whatsapp/numbers/${configId}/disconnect`
    )
  );
  return res.ok ? { ok: true, ...res.data } : { ok: false, error: res.error };
}

/** Deletes a WhatsApp Web number for good, with its conversations. */
export async function deleteEvolutionNumberAction(configId: string): Promise<DeleteNumberResult> {
  const res = changed(await api.delete(route`whatsapp/numbers/${configId}`));
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

/** Makes one of the clinic's numbers its main number. */
export async function setPrimaryNumberAction(configId: string): Promise<SetPrimaryResult> {
  const res = changed(await api.put(route`whatsapp/numbers/${configId}/primary`));
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

/** What deleting a number would delete (for the confirm popup). */
export async function getNumberRemovalImpactAction(configId: string): Promise<RemovalImpactResult> {
  const res = await api.get<NumberRemovalImpact>(
    route`whatsapp/numbers/${configId}/removal-impact`
  );
  return res.ok ? { ok: true, impact: res.data } : { ok: false, error: res.error };
}

/** Moves a number to a branch, or makes it clinic-level (branchId null). */
export async function setNumberBranchAction(
  configId: string,
  branchId: string | null
): Promise<SetBranchResult> {
  const res = changed(await api.put(route`whatsapp/numbers/${configId}/branch`, { branchId }));
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}
