"use server";

import { revalidatePath } from "next/cache";
import { api, withQuery } from "@/lib/api";
import type { ReportScheduleInput } from "@clinica/core/lib/validations/exports";

// The patient-data export (docs/data-export.md): apps/api/src/modules/exports. The browser
// downloads the file itself from GET /api/exports.

type ExportPatient = { id: string; name: string; phone: string | null };

export async function searchExportPatientsAction(query: string): Promise<ExportPatient[]> {
  const res = await api.get<ExportPatient[]>(withQuery("exports/patients", { query }));
  return res.ok ? res.data : [];
}

export async function saveReportScheduleAction(
  input: ReportScheduleInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await api.put("exports/schedule", input);
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath("/admin/reports/export");
  return { ok: true };
}
