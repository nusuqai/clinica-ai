"use server";

import { revalidatePath } from "next/cache";
import type { OperationStatus } from "@prisma/client";
import { api, route, withQuery, type ApiResult } from "@/lib/api";
import type { UploadTarget } from "@clinica/core/lib/storage";
import type { NewFile, UploadedFile } from "@clinica/core/lib/validations/attachments";
import type {
  NewOperationInput,
  OperationPatchInput,
  OperationPaymentInput,
  OperationTimeInput,
} from "@clinica/core/lib/validations/operations";
import type { OperationMessageKind } from "@clinica/core/server/services/operations";

// Operation cases (العمليات): apps/api/src/modules/operations.

type Failed = { ok: false; error: string };
type OperationActionResult = { ok: true } | Failed;
/** What a new time clashes with in the surgeon's day: shown, not refused. */
type Conflicts = { conflicts: string[] };

/** Answers the component, and refreshes the pages that show operations. */
function saved<T extends object | void>(res: ApiResult<T>): ({ ok: true } & T) | Failed {
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath("/admin/operations", "layout");
  revalidatePath("/admin/patients", "layout");
  return { ok: true, ...res.data };
}

export async function createOperationAction(input: NewOperationInput) {
  return saved(await api.post<{ id: string }>("operations", input));
}

/** A field left out stays as it is; null clears it. */
export async function updateOperationAction(operationId: string, input: OperationPatchInput) {
  return saved(await api.patch<Conflicts>(route`operations/${operationId}`, input));
}

export async function previewScheduleConflictsAction(
  operationId: string,
  input: OperationTimeInput
): Promise<({ ok: true } & Conflicts) | Failed> {
  const res = await api.get<Conflicts>(
    withQuery(route`operations/${operationId}/schedule-conflicts`, input)
  );
  return res.ok ? { ok: true, ...res.data } : { ok: false, error: res.error };
}

export async function scheduleOperationAction(operationId: string, input: OperationTimeInput) {
  return saved(await api.put<Conflicts>(route`operations/${operationId}/schedule`, input));
}

export async function setOperationStatusAction(
  operationId: string,
  status: OperationStatus,
  reason?: string | null
): Promise<OperationActionResult> {
  return saved(await api.put(route`operations/${operationId}/status`, { status, reason }));
}

// ─── Checklist and payments ───────────────────────────────────────────────────

export async function addChecklistItemsAction(
  operationId: string,
  labels: string[]
): Promise<OperationActionResult> {
  return saved(await api.post(route`operations/${operationId}/checklist`, { labels }));
}

export async function setChecklistItemDoneAction(
  itemId: string,
  done: boolean
): Promise<OperationActionResult> {
  return saved(await api.put(route`operation-checklist/${itemId}`, { done }));
}

export async function removeChecklistItemAction(itemId: string): Promise<OperationActionResult> {
  return saved(await api.delete(route`operation-checklist/${itemId}`));
}

export async function addOperationPaymentAction(
  operationId: string,
  input: OperationPaymentInput
): Promise<OperationActionResult> {
  return saved(await api.post(route`operations/${operationId}/payments`, input));
}

export async function removeOperationPaymentAction(
  paymentId: string
): Promise<OperationActionResult> {
  return saved(await api.delete(route`operation-payments/${paymentId}`));
}

// ─── Message to the patient ───────────────────────────────────────────────────

export async function previewOperationMessageAction(
  operationId: string,
  kind: OperationMessageKind
): Promise<{ ok: true; text: string } | Failed> {
  const res = await api.get<{ text: string }>(
    withQuery(route`operations/${operationId}/message`, { kind })
  );
  return res.ok ? { ok: true, text: res.data.text } : { ok: false, error: res.error };
}

/** Waits for WhatsApp, which can be slow. */
export async function sendOperationMessageAction(
  operationId: string,
  kind: OperationMessageKind,
  text?: string | null
): Promise<OperationActionResult> {
  const path = route`operations/${operationId}/message`;
  const res = saved(await api.post(path, { kind, text }, { timeoutMs: 4 * 60_000 }));
  if (res.ok) revalidatePath("/admin/messages", "page");
  return res;
}

// ─── Files ────────────────────────────────────────────────────────────────────

// The browser sends the bytes straight to storage between these two (lib/upload.ts).

export async function createOperationAttachmentUploadAction(
  operationId: string,
  file: NewFile
): Promise<{ ok: true; target: UploadTarget } | Failed> {
  const path = route`operations/${operationId}/attachments/upload`;
  const res = await api.post<UploadTarget>(path, file);
  return res.ok ? { ok: true, target: res.data } : { ok: false, error: res.error };
}

export async function confirmOperationAttachmentAction(operationId: string, file: UploadedFile) {
  return saved(await api.post<{ id: string }>(route`operations/${operationId}/attachments`, file));
}

export async function deleteOperationAttachmentAction(
  attachmentId: string
): Promise<OperationActionResult> {
  return saved(await api.delete(route`operation-attachments/${attachmentId}`));
}
