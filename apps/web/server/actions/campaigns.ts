"use server";

import type { CampaignRecipientStatus } from "@prisma/client";
import { api, route, withQuery, type ApiResult } from "@/lib/api";
import { revalidatePath } from "next/cache";
import type { Json } from "@clinica/core/lib/json";
import type { MessageTemplate } from "@clinica/core/lib/meta/whatsapp";
import type { UploadTarget } from "@clinica/core/lib/storage";
import type { CampaignDraftValues } from "@clinica/core/lib/validations/campaigns";
import type { listCampaignRecipients } from "@clinica/core/server/services/campaigns/campaigns";
import type {
  CampaignControl,
  CampaignPreview,
} from "@clinica/core/server/services/campaigns/manage";
import type { listOptOuts } from "@clinica/core/server/services/campaigns/optOut";

// Bulk WhatsApp messages: apps/api/src/modules/campaigns.

/** Adding up an audience checks its pasted phones with WhatsApp first. */
const SLOW = { timeoutMs: 3 * 60_000 };

function refreshed<T>(res: ApiResult<T>): ApiResult<T> {
  if (res.ok) {
    revalidatePath("/admin/campaigns", "page");
    revalidatePath("/admin/campaigns/[id]", "page");
  }
  return res;
}

// ─── A new campaign ──────────────────────────────────────────────────────────

/** Where the browser uploads the campaign's file to. */
export async function createCampaignMediaUpload(
  mimeType: string,
  size: number
): Promise<ApiResult<UploadTarget>> {
  return api.post("campaigns/uploads", { mimeType, size });
}

/** The approved templates of the official number. */
export async function fetchCampaignTemplates(): Promise<ApiResult<MessageTemplate[]>> {
  return api.get("campaigns/templates");
}

export async function previewCampaignAction(
  draft: CampaignDraftValues
): Promise<ApiResult<CampaignPreview>> {
  return api.post("campaigns/preview", draft, SLOW);
}

/** `error` has one line for each problem of the form. */
export async function createCampaignAction(
  draft: CampaignDraftValues
): Promise<ApiResult<{ campaignId: string }>> {
  return refreshed(await api.post<{ campaignId: string }>("campaigns", draft, SLOW));
}

// ─── A running campaign ──────────────────────────────────────────────────────

export async function campaignControlAction(
  campaignId: string,
  action: CampaignControl
): Promise<ApiResult> {
  return refreshed(await api.post(route`campaigns/${campaignId}/control`, { action }));
}

export async function resumeNumberAction(campaignId: string, configId: string): Promise<ApiResult> {
  return refreshed(await api.post(route`campaigns/${campaignId}/numbers/${configId}/resume`));
}

/** Gives those still waiting on one number to another. */
export async function moveRecipientsAction(
  campaignId: string,
  fromConfigId: string,
  toConfigId: string
): Promise<ApiResult<{ moved: number }>> {
  const path = route`campaigns/${campaignId}/numbers/${fromConfigId}/move`;
  return refreshed(await api.post<{ moved: number }>(path, { toConfigId }));
}

type RecipientsPage = Json<Awaited<ReturnType<typeof listCampaignRecipients>>>;

/** Null: couldn't check. */
export async function campaignRecipientsAction(
  campaignId: string,
  filter: {
    status?: CampaignRecipientStatus | null;
    whatsappConfigId?: string | null;
    query?: string | null;
    page?: number;
  }
): Promise<RecipientsPage | null> {
  const res = await api.get<RecipientsPage>(
    withQuery(route`campaigns/${campaignId}/recipients`, filter)
  );
  return res.ok ? res.data : null;
}

// ─── The opted-out list ──────────────────────────────────────────────────────

export type OptOutRow = Json<Awaited<ReturnType<typeof listOptOuts>>[number]>;

/** Null: couldn't check. */
export async function listOptOutsAction(query?: string): Promise<OptOutRow[] | null> {
  const res = await api.get<OptOutRow[]>(withQuery("campaigns/opt-outs", { query }));
  return res.ok ? res.data : null;
}

/** The phones in a pasted text; `invalid` is what wasn't a phone. */
export async function addOptOutsAction(
  text: string
): Promise<ApiResult<{ added: number; invalid: string[] }>> {
  return api.post("campaigns/opt-outs", { text });
}

export async function removeOptOutAction(address: string): Promise<ApiResult> {
  return api.post("campaigns/opt-outs/remove", { address });
}

// ─── The patient's page ──────────────────────────────────────────────────────

/** Which branch's number sends them campaigns; null: the one they visit most. */
export async function setHomeBranchAction(
  patientId: string,
  branchId: string | null
): Promise<ApiResult> {
  const res = await api.put(route`patients/${patientId}/home-branch`, { branchId });
  if (res.ok) revalidatePath("/admin/patients/[id]", "page");
  return res;
}
