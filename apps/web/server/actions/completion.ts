"use server";

import { api, done, route } from "@/lib/api";
import type { CompleteVisitValues } from "@clinica/core/lib/validations/appointments";
import type { CompletionDraft } from "@clinica/core/server/services/completion";

// The completion window: apps/api/src/modules/appointments/completion.controller.ts.

export async function getCompletionDraftAction(appointmentId: string) {
  const res = await api.get<CompletionDraft>(route`appointments/${appointmentId}/completion`);
  return res.ok ? { draft: res.data } : { error: res.error };
}

export async function completeVisitAction(appointmentId: string, visit: CompleteVisitValues) {
  const res = await api.post<{ rewards: number }>(
    route`appointments/${appointmentId}/completion`,
    visit
  );
  if (!res.ok) return { error: res.error };
  done(
    res,
    "/admin/appointments/[id]",
    "/doctor/appointments",
    "/doctor/appointments/[id]",
    "/doctor"
  );
  return { success: true as const, rewards: res.data.rewards };
}
