"use server";

import { revalidatePath } from "next/cache";
import { api, route, type ApiResult } from "@/lib/api";
import type { UploadTarget } from "@clinica/core/lib/storage";
import type { NewFile, UploadedFile } from "@clinica/core/lib/validations/attachments";

// A visit's files: apps/api/src/modules/medical-records. The browser sends the bytes
// straight to storage between the first two actions (lib/upload.ts).

type AttachmentResult = { ok: true } | { ok: false; error: string };

function refresh(res: ApiResult<unknown>): AttachmentResult {
  if (!res.ok) return { ok: false, error: res.error };
  for (const page of [
    "/admin/appointments/[id]",
    "/admin/patients/[id]",
    "/doctor/appointments/[id]",
    "/doctor/patients/[id]",
  ]) {
    revalidatePath(page, "page");
  }
  return { ok: true };
}

export async function createAppointmentAttachmentUploadAction(
  appointmentId: string,
  file: NewFile
): Promise<{ ok: true; target: UploadTarget } | { ok: false; error: string }> {
  const path = route`appointments/${appointmentId}/attachments/upload`;
  const res = await api.post<UploadTarget>(path, file);
  return res.ok ? { ok: true, target: res.data } : { ok: false, error: res.error };
}

export async function confirmAppointmentAttachmentAction(
  appointmentId: string,
  file: UploadedFile
) {
  return refresh(await api.post(route`appointments/${appointmentId}/attachments`, file));
}

export async function renameAppointmentAttachmentAction(attachmentId: string, fileName: string) {
  return refresh(await api.patch(route`attachments/${attachmentId}`, { fileName }));
}

export async function deleteAppointmentAttachmentAction(attachmentId: string) {
  return refresh(await api.delete(route`attachments/${attachmentId}`));
}
