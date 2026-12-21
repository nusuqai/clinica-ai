"use server";

import { requirePlatformAdmin } from "@/lib/auth";
import { revalidatePlatform } from "@/lib/platform/revalidate";
import {
  setClinicAiEnabled,
  setClinicVoiceReplyEnabled,
  setClinicImageAnalysisEnabled,
  setClinicImageAutoReplyEnabled,
  setClinicDebounceSeconds,
  DEBOUNCE_SECONDS_MIN,
  DEBOUNCE_SECONDS_MAX,
} from "@clinica/core/server/services/aiCredit";

// The clinic AI switches (server/actions/ai.ts) as the platform console uses
// them: same services, but the clinic is named explicitly — the console runs on
// the root domain, with no tenant host to read it from.

type ActionError = { ok: false; reason: "error"; message?: string };

async function toggle(
  clinicId: string,
  enabled: boolean,
  set: (clinicId: string, enabled: boolean) => Promise<unknown>
): Promise<{ ok: true; enabled: boolean } | ActionError> {
  await requirePlatformAdmin();
  try {
    await set(clinicId, enabled);
    revalidatePlatform();
    return { ok: true, enabled };
  } catch (err) {
    console.error("Failed to update clinic AI setting:", err);
    return { ok: false, reason: "error" };
  }
}

export async function platformToggleClinicAiAction(clinicId: string, enabled: boolean) {
  return toggle(clinicId, enabled, setClinicAiEnabled);
}

export async function platformToggleClinicVoiceReplyAction(clinicId: string, enabled: boolean) {
  return toggle(clinicId, enabled, setClinicVoiceReplyEnabled);
}

export async function platformToggleClinicImageAnalysisAction(clinicId: string, enabled: boolean) {
  return toggle(clinicId, enabled, setClinicImageAnalysisEnabled);
}

export async function platformToggleClinicImageAutoReplyAction(clinicId: string, enabled: boolean) {
  return toggle(clinicId, enabled, setClinicImageAutoReplyEnabled);
}

export async function platformSetClinicDebounceSecondsAction(
  clinicId: string,
  seconds: number
): Promise<{ ok: true; seconds: number } | ActionError> {
  await requirePlatformAdmin();
  if (!Number.isFinite(seconds)) {
    return {
      ok: false,
      reason: "error",
      message: `أدخل رقماً بين ${DEBOUNCE_SECONDS_MIN} و ${DEBOUNCE_SECONDS_MAX} ثانية.`,
    };
  }
  try {
    const stored = await setClinicDebounceSeconds(clinicId, seconds);
    revalidatePlatform();
    return { ok: true, seconds: stored };
  } catch (err) {
    console.error("Failed to set clinic debounce seconds:", err);
    return { ok: false, reason: "error" };
  }
}
