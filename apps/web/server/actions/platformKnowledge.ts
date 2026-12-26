"use server";

import { api, route, type ApiResult } from "@/lib/api";
import { revalidatePlatform } from "@/lib/platform/revalidate";
import type { KnowledgeDocValues } from "@clinica/core/lib/validations/platform";

// What a clinic's AI agent can look up: apps/api/src/modules/platform. The clinic reads
// it at /admin/knowledge.

type Saved = { success: true; error?: undefined } | { error: string };
type Doc = { clinicId: string; id: string };

function saved(res: ApiResult<unknown>): Saved {
  if (!res.ok) return { error: res.error };
  revalidatePlatform();
  return { success: true };
}

const doc = ({ clinicId, id }: Doc) => route`platform/clinics/${clinicId}/knowledge/${id}`;

export async function createClinicKnowledgeDocAction({
  clinicId,
  ...input
}: { clinicId: string } & KnowledgeDocValues): Promise<Saved> {
  return saved(await api.post<unknown>(route`platform/clinics/${clinicId}/knowledge`, input));
}

export async function updateClinicKnowledgeDocAction({
  clinicId,
  id,
  ...input
}: Doc & KnowledgeDocValues): Promise<Saved> {
  return saved(await api.put(doc({ clinicId, id }), input));
}

export async function toggleClinicKnowledgeDocActiveAction({
  isActive,
  ...of
}: Doc & { isActive: boolean }): Promise<Saved> {
  return saved(await api.patch(`${doc(of)}/active`, { isActive }));
}

export async function deleteClinicKnowledgeDocAction(of: Doc): Promise<Saved> {
  return saved(await api.delete(doc(of)));
}
