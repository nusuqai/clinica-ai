"use server";

import { api, done, route } from "@/lib/api";
import type { RecordFormValues } from "@clinica/core/lib/validations/treatment";
import type { RevisionView, TreatmentRecordView } from "@clinica/core/server/services/treatments";

// Treatment records: apps/api/src/modules/medical-records. The API decides what the caller
// may write: a doctor their own visits, a member with "medical_records" any in the clinic.

const PAGES = [
  "/admin/patients/[id]",
  "/admin/appointments/[id]",
  "/doctor/appointments",
  "/doctor/appointments/[id]",
  "/doctor/patients/[id]",
];

export async function createRecordAction(appointmentId: string, values: RecordFormValues) {
  return done(await api.post(route`appointments/${appointmentId}/record`, values), ...PAGES);
}

export async function updateRecordAction(recordId: string, values: RecordFormValues) {
  return done(await api.put(route`medical-records/${recordId}`, values), ...PAGES);
}

/** The visit's record, or null: loaded when the form opens. */
export async function getRecordForAppointmentAction(appointmentId: string) {
  const res = await api.get<{ record: TreatmentRecordView | null }>(
    route`appointments/${appointmentId}/record`
  );
  return res.ok ? res.data : { error: res.error };
}

export async function getRecordRevisionsAction(recordId: string) {
  const res = await api.get<RevisionView[]>(route`medical-records/${recordId}/revisions`);
  return res.ok ? { revisions: res.data } : { error: res.error };
}
