"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";

// How the clinic's AI agent answers: apps/api/src/modules/ai-agent.

type ActionError = {
  ok: false;
  reason: "unauthorized" | "forbidden" | "error";
  message?: string;
};
type ToggleResult = { ok: true; enabled: boolean } | ActionError;

async function save<T = void>(
  setting: string,
  value: object
): Promise<{ ok: true; data: T } | ActionError> {
  const res = await api.put<T>(`ai-settings/${setting}`, value);
  if (res.ok) {
    revalidatePath("/admin/ai", "page");
    return res;
  }
  const reasons: Record<number, ActionError["reason"]> = { 401: "unauthorized", 403: "forbidden" };
  return { ok: false, reason: reasons[res.status] ?? "error", message: res.error };
}

async function toggle(setting: string, enabled: boolean): Promise<ToggleResult> {
  const res = await save(setting, { enabled });
  return res.ok ? { ok: true, enabled } : res;
}

/** The clinic's AI agent, in all conversations. */
export async function toggleClinicAiAction(enabled: boolean): Promise<ToggleResult> {
  return toggle("agent", enabled);
}

/** Answering a patient's voice note with speech. */
export async function toggleClinicVoiceReplyAction(enabled: boolean): Promise<ToggleResult> {
  return toggle("voice-reply", enabled);
}

/** Reading patients' photos; when off, a human reviews them. */
export async function toggleClinicImageAnalysisAction(enabled: boolean): Promise<ToggleResult> {
  return toggle("image-analysis", enabled);
}

/** Answering a photo that was read, or only storing what it says for the team. */
export async function toggleClinicImageAutoReplyAction(enabled: boolean): Promise<ToggleResult> {
  return toggle("image-auto-reply", enabled);
}

/** Seconds of silence before the agent answers. Returns the value actually stored. */
export async function setClinicDebounceSecondsAction(
  seconds: number
): Promise<{ ok: true; seconds: number } | ActionError> {
  const res = await save<{ seconds: number }>("debounce", { seconds });
  return res.ok ? { ok: true, seconds: res.data.seconds } : res;
}
