"use server";

import { revalidatePath } from "next/cache";
import type { ClinicKind } from "@prisma/client";
import { api, dataOrThrow, route, withQuery, type ApiResult } from "@/lib/api";
import { revalidatePlatform } from "@/lib/platform/revalidate";
import type { Paginated } from "@clinica/core/lib/pagination";
import type { UploadTarget } from "@clinica/core/lib/storage";
import type {
  ClinicAiProfileValues,
  ClinicPatchInput,
  CreateClinicMemberValues,
  CreateClinicValues,
  LogoFileInput,
} from "@clinica/core/lib/validations/platform";
import type { ClinicRequestValues } from "@clinica/core/lib/validations/public";
import type {
  ClinicRequestRow,
  CreatedClinic,
  PlatformClinicRow,
} from "@clinica/core/server/services/platformClinics";

// Clinics and the requests for new ones: apps/api/src/modules/platform.

type Saved = { success: true; error?: undefined } | { success?: undefined; error: string };

function saved(res: ApiResult): Saved {
  if (!res.ok) return { error: res.error };
  revalidatePlatform();
  return { success: true };
}

export async function clinicsPageAction(
  filters: { query?: string; active?: string },
  page: number
) {
  const path = withQuery("platform/clinics", { ...filters, page });
  return dataOrThrow(await api.get<Paginated<PlatformClinicRow>>(path));
}

export async function requestsPageAction(filters: { status?: string }, page: number) {
  const path = withQuery("platform/clinic-requests", { ...filters, page });
  return dataOrThrow(await api.get<Paginated<ClinicRequestRow>>(path));
}

/** Anyone, from the main site. */
export async function submitClinicRequest(values: ClinicRequestValues): Promise<Saved> {
  const res = await api.post("clinic-requests", values);
  return res.ok ? { success: true } : { error: res.error };
}

export async function rejectClinicRequest(requestId: string): Promise<Saved> {
  return saved(await api.post(route`platform/clinic-requests/${requestId}/reject`));
}

/** Creates a clinic and its admin; with `requestId`, approves that request with it. */
export async function createClinic(
  values: CreateClinicValues,
  requestId?: string
): Promise<{ ok: true; clinic: CreatedClinic } | { ok: false; error: string }> {
  const res = await api.post<CreatedClinic>("platform/clinics", { ...values, requestId });
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePlatform();
  return { ok: true, clinic: res.data };
}

/** Where the browser uploads a logo to; `publicUrl` is then saved with the clinic. */
export async function clinicLogoUploadAction(file: LogoFileInput) {
  const res = await api.post<UploadTarget & { publicUrl: string }>(
    "platform/clinic-logos/upload",
    file
  );
  return res.ok ? { data: res.data } : { error: res.error };
}

export async function updateClinic(clinicId: string, values: ClinicPatchInput): Promise<Saved> {
  return saved(await api.patch(route`platform/clinics/${clinicId}`, values));
}

/** A manager or staff member who can sign in at once with this password; nothing is emailed. */
export async function createClinicMemberAction(
  clinicId: string,
  values: CreateClinicMemberValues
): Promise<Saved> {
  return saved(await api.post(route`platform/clinics/${clinicId}/members`, values));
}

export async function updateClinicAiProfileAction(
  clinicId: string,
  values: ClinicAiProfileValues
): Promise<Saved> {
  return saved(await api.put(route`platform/clinics/${clinicId}/ai-profile`, values));
}

export async function setClinicKindAction(clinicId: string, kind: ClinicKind): Promise<Saved> {
  const res = saved(await api.put(route`platform/clinics/${clinicId}/kind`, { kind }));
  // The clinic's landing page and dashboard both render differently per kind.
  if (res.success) revalidatePath("/", "layout");
  return res;
}
