"use server";

import { api, route } from "@/lib/api";
import { revalidatePlatform } from "@/lib/platform/revalidate";
import { whatsappFailure, whatsappNumbers } from "@/lib/whatsapp-numbers";
import type { MessageTemplate } from "@clinica/core/lib/meta/whatsapp";
import type {
  CreateTemplateValues,
  WhatsappConnectionValues,
} from "@clinica/core/lib/validations/platform";

// WhatsApp for the clinic the console has open: apps/api/src/modules/platform. The clinic
// links its own WhatsApp Web numbers too (whatsapp.ts), but only the platform team sets up
// the official number and writes its templates.

const official = (clinicId: string) => route`platform/clinics/${clinicId}/official-whatsapp`;

// ─── Official number ─────────────────────────────────────────────────────────

/** A blank token keeps the saved one. */
export async function saveClinicWhatsappConfigAction({
  clinicId,
  ...input
}: { clinicId: string } & WhatsappConnectionValues) {
  const res = await api.put<{ webhookToken: string; verifyToken: string }>(
    official(clinicId),
    input
  );
  if (!res.ok) return whatsappFailure(res);
  revalidatePlatform();
  return { ok: true as const, ...res.data };
}

/** Removes the official number so another clinic can use it. */
export async function disconnectClinicWhatsappAction(input: { clinicId: string }) {
  const res = await api.delete(official(input.clinicId));
  if (!res.ok) return { ok: false as const, error: res.error };
  revalidatePlatform();
  return { ok: true as const };
}

// ─── Numbers (WhatsApp Web, + main number) ───────────────────────────────────

const numbers = (clinicId: string) =>
  whatsappNumbers(route`platform/clinics/${clinicId}/numbers`, revalidatePlatform);
type OfNumber = { clinicId: string; configId: string };

/** Links a phone: `configId` null attaches a new number, else re-links that one. */
export async function startClinicEvolutionAction(input: {
  clinicId: string;
  configId: string | null;
  phone?: string;
  /** New numbers: the branch it belongs to (null = clinic-level). */
  branchId?: string | null;
}) {
  return numbers(input.clinicId).start(input.configId, input.phone, input.branchId);
}

export async function getClinicEvolutionStatusAction({ clinicId, configId }: OfNumber) {
  return numbers(clinicId).status(configId);
}

export async function syncClinicEvolutionHistoryAction({
  clinicId,
  configId,
  mode,
}: OfNumber & { mode: "fresh" | "resume" }) {
  return numbers(clinicId).sync(configId, mode);
}

export async function stopClinicEvolutionHistoryAction({ clinicId, configId }: OfNumber) {
  return numbers(clinicId).stopSync(configId);
}

export async function disconnectClinicEvolutionAction({ clinicId, configId }: OfNumber) {
  return numbers(clinicId).disconnect(configId);
}

export async function deleteClinicEvolutionNumberAction({ clinicId, configId }: OfNumber) {
  return numbers(clinicId).remove(configId);
}

export async function setClinicPrimaryNumberAction({ clinicId, configId }: OfNumber) {
  return numbers(clinicId).setPrimary(configId);
}

export async function getClinicNumberRemovalImpactAction({ clinicId, configId }: OfNumber) {
  return numbers(clinicId).impact(configId);
}

export async function setClinicNumberBranchAction({
  clinicId,
  configId,
  branchId,
}: OfNumber & { branchId: string | null }) {
  return numbers(clinicId).setBranch(configId, branchId);
}

// ─── Templates ───────────────────────────────────────────────────────────────

export async function listClinicTemplatesAction(input: { clinicId: string }) {
  const res = await api.get<MessageTemplate[]>(`${official(input.clinicId)}/templates`);
  return res.ok ? { ok: true as const, templates: res.data } : whatsappFailure(res);
}

/** Sends the template to Meta for approval; answers the state it is in there. */
export async function createClinicTemplateAction({
  clinicId,
  ...input
}: { clinicId: string } & CreateTemplateValues) {
  const res = await api.post<{ status: string }>(`${official(clinicId)}/templates`, input);
  if (!res.ok) return whatsappFailure(res);
  revalidatePlatform();
  return { ok: true as const, status: res.data.status };
}

export async function deleteClinicTemplateAction(input: { clinicId: string; name: string }) {
  const res = await api.delete(official(input.clinicId) + route`/templates/${input.name}`);
  if (!res.ok) return whatsappFailure(res);
  revalidatePlatform();
  return { ok: true as const };
}

/** One-off, to any phone: unlike the inbox's, it isn't written into a conversation. */
export async function sendClinicTemplateToNumberAction({
  clinicId,
  ...input
}: {
  clinicId: string;
  phone: string;
  name: string;
  language: string;
  variables: string[];
}) {
  const res = await api.post(`${official(clinicId)}/templates/send`, input);
  return res.ok ? { ok: true as const } : whatsappFailure(res);
}
