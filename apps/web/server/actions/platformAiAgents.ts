"use server";

import { api, route, type ApiResult } from "@/lib/api";
import { revalidatePlatform } from "@/lib/platform/revalidate";
import type { AiAgentInput } from "@clinica/core/server/services/aiAgents";

// A clinic's AI employees: apps/api/src/modules/platform.

type ActionResult = { ok: true } | { ok: false; error: string };

function saved(res: ApiResult<unknown>): ActionResult {
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePlatform();
  return { ok: true };
}

export async function createClinicAiAgentAction(
  clinicId: string,
  input: AiAgentInput
): Promise<ActionResult> {
  return saved(await api.post<unknown>(route`platform/clinics/${clinicId}/agents`, input));
}

export async function updateClinicAiAgentAction(
  clinicId: string,
  agentId: string,
  input: AiAgentInput
): Promise<ActionResult> {
  return saved(await api.put(route`platform/clinics/${clinicId}/agents/${agentId}`, input));
}

/** On: numbers without agents of their own go to the reception agent, which hands patients
 *  to the branches' agents. */
export async function setClinicBranchRoutingAction(
  clinicId: string,
  enabled: boolean
): Promise<ActionResult> {
  return saved(
    await api.put(route`platform/clinics/${clinicId}/agents/branch-routing`, { enabled })
  );
}

export async function deleteClinicAiAgentAction(
  clinicId: string,
  agentId: string
): Promise<ActionResult> {
  return saved(await api.delete(route`platform/clinics/${clinicId}/agents/${agentId}`));
}
