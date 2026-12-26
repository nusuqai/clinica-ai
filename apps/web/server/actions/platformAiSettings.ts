"use server";

import { api, route, type ApiResult } from "@/lib/api";
import { revalidatePlatform } from "@/lib/platform/revalidate";

// The clinic's AI switches (server/actions/ai.ts), for the clinic the console has open:
// apps/api/src/modules/platform.

type ActionError = { ok: false; reason: "error"; message: string };

async function save<T = void>(
  clinicId: string,
  setting: string,
  value: object
): Promise<Extract<ApiResult<T>, { ok: true }> | ActionError> {
  const path = route`platform/clinics/${clinicId}/ai-settings/${setting}`;
  const res = await api.put<T>(path, value);
  if (!res.ok) return { ok: false, reason: "error", message: res.error };
  revalidatePlatform();
  return res;
}

async function toggle(clinicId: string, setting: string, enabled: boolean) {
  const res = await save(clinicId, setting, { enabled });
  return res.ok ? { ok: true as const, enabled } : res;
}

export async function platformToggleClinicAiAction(clinicId: string, enabled: boolean) {
  return toggle(clinicId, "agent", enabled);
}

export async function platformToggleClinicVoiceReplyAction(clinicId: string, enabled: boolean) {
  return toggle(clinicId, "voice-reply", enabled);
}

export async function platformToggleClinicImageAnalysisAction(clinicId: string, enabled: boolean) {
  return toggle(clinicId, "image-analysis", enabled);
}

export async function platformToggleClinicImageAutoReplyAction(clinicId: string, enabled: boolean) {
  return toggle(clinicId, "image-auto-reply", enabled);
}

/** Returns the value actually stored. */
export async function platformSetClinicDebounceSecondsAction(
  clinicId: string,
  seconds: number
): Promise<{ ok: true; seconds: number } | ActionError> {
  const res = await save<{ seconds: number }>(clinicId, "debounce", { seconds });
  return res.ok ? { ok: true, seconds: res.data.seconds } : res;
}
