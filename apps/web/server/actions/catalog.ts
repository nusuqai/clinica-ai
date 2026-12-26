"use server";

import { revalidatePath } from "next/cache";
import { api, route, type ApiResult } from "@/lib/api";
import type { applyCatalogTemplate } from "@clinica/core/server/services/catalog";
import type { PackageQuote } from "@clinica/core/server/services/packages";

// The service catalog, offers and packages: apps/api/src/modules/catalog.

type ActionResult = { success?: true; error?: string };
type TemplateCounts = Extract<
  Awaited<ReturnType<typeof applyCatalogTemplate>>,
  { ok: true }
>["data"];

function catalogResult(res: ApiResult): ActionResult {
  if (!res.ok) return { error: res.error };
  revalidatePath("/admin/services", "layout");
  revalidatePath("/admin/doctors", "layout");
  return { success: true };
}

function catalogData<T>(res: ApiResult<T>) {
  if (!res.ok) return { error: res.error };
  catalogResult({ ok: true, data: undefined });
  return { success: true as const, ...res.data, error: undefined };
}

// ─── Categories ───────────────────────────────────────────────────────────────

export async function createCategoryAction(name: string) {
  return catalogData(await api.post<{ id: string }>("catalog/categories", { name }));
}

export async function renameCategoryAction(
  categoryId: string,
  name: string
): Promise<ActionResult> {
  return catalogResult(await api.patch(route`catalog/categories/${categoryId}`, { name }));
}

export async function setCategoryActiveAction(
  categoryId: string,
  isActive: boolean
): Promise<ActionResult> {
  return catalogResult(await api.patch(route`catalog/categories/${categoryId}`, { isActive }));
}

export async function reorderCategoriesAction(ids: string[]): Promise<ActionResult> {
  return catalogResult(await api.put("catalog/categories/order", { ids }));
}

export async function deleteCategoryAction(categoryId: string): Promise<ActionResult> {
  return catalogResult(await api.delete(route`catalog/categories/${categoryId}`));
}

export async function applyCatalogTemplateAction(key: string) {
  return catalogData(await api.post<TemplateCounts>("catalog/template", { key }));
}

// ─── Services ─────────────────────────────────────────────────────────────────

export async function createServiceAction(input: unknown) {
  return catalogData(await api.post<{ id: string }>("catalog/services", input));
}

export async function updateServiceAction(
  serviceId: string,
  input: unknown
): Promise<ActionResult> {
  return catalogResult(await api.put(route`catalog/services/${serviceId}`, input));
}

export async function setServiceActiveAction(
  serviceId: string,
  isActive: boolean
): Promise<ActionResult> {
  return catalogResult(await api.patch(route`catalog/services/${serviceId}`, { isActive }));
}

export async function deleteServiceAction(serviceId: string): Promise<ActionResult> {
  return catalogResult(await api.delete(route`catalog/services/${serviceId}`));
}

export async function setDoctorServicesAction(
  doctorId: string,
  input: unknown
): Promise<ActionResult> {
  return catalogResult(await api.put(route`catalog/doctors/${doctorId}/services`, input));
}

// ─── Offers ───────────────────────────────────────────────────────────────────

export async function createOfferAction(input: unknown) {
  return catalogData(await api.post<{ id: string }>("offers", input));
}

export async function updateOfferAction(offerId: string, input: unknown): Promise<ActionResult> {
  return catalogResult(await api.put(route`offers/${offerId}`, input));
}

export async function setOfferActiveAction(
  offerId: string,
  isActive: boolean
): Promise<ActionResult> {
  return catalogResult(await api.patch(route`offers/${offerId}`, { isActive }));
}

export async function duplicateOfferAction(offerId: string): Promise<ActionResult> {
  return catalogResult(await api.post(route`offers/${offerId}/duplicate`));
}

export async function deleteOfferAction(offerId: string): Promise<ActionResult> {
  return catalogResult(await api.delete(route`offers/${offerId}`));
}

// ─── Packages on sale ─────────────────────────────────────────────────────────

export async function createPackageAction(input: unknown) {
  return catalogData(await api.post<{ id: string }>("catalog/packages", input));
}

export async function updatePackageAction(
  packageId: string,
  input: unknown
): Promise<ActionResult> {
  return catalogResult(await api.put(route`catalog/packages/${packageId}`, input));
}

export async function setPackageActiveAction(
  packageId: string,
  isActive: boolean
): Promise<ActionResult> {
  return catalogResult(await api.patch(route`catalog/packages/${packageId}`, { isActive }));
}

export async function deletePackageAction(packageId: string): Promise<ActionResult> {
  return catalogResult(await api.delete(route`catalog/packages/${packageId}`));
}

// ─── Packages patients own ────────────────────────────────────────────────────

function patientResult(res: ApiResult<{ patientId: string }>): ActionResult {
  if (!res.ok) return { error: res.error };
  revalidatePath(`/admin/patients/${res.data.patientId}`, "page");
  return { success: true };
}

/** Price of a package for a branch today (offer applied) — the sell dialog's preview. */
export async function quotePackageAction(packageId: string, branchId: string) {
  const query = new URLSearchParams({ packageId, branchId });
  const res = await api.get<PackageQuote>(`patient-packages/quote?${query}`);
  return res.ok ? { quote: res.data } : { error: res.error };
}

export async function sellPackageAction(input: unknown): Promise<ActionResult> {
  return patientResult(await api.post("patient-packages", input));
}

export async function confirmPackagePaymentAction(id: string): Promise<ActionResult> {
  return patientResult(await api.post(route`patient-packages/${id}/confirm-payment`));
}

export async function adjustBalanceAction(input: unknown): Promise<ActionResult> {
  return patientResult(await api.post("patient-packages/adjust", input));
}

export async function extendPackageAction(input: unknown): Promise<ActionResult> {
  return patientResult(await api.post("patient-packages/extend", input));
}

export async function cancelPatientPackageAction(input: unknown): Promise<ActionResult> {
  return patientResult(await api.post("patient-packages/cancel", input));
}
