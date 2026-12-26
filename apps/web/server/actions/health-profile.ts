"use server";

import { api, done, route } from "@/lib/api";

/** The team edits a patient's health profile: apps/api/src/modules/patients. */
export async function saveStaffHealthAnswersAction(
  patientId: string,
  answers: Record<string, unknown>
) {
  return done(
    await api.put(route`patients/${patientId}/health-answers`, { answers }),
    "/admin/patients/[id]",
    "/doctor/patients/[id]"
  );
}
