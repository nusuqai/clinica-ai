"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { whatsappFailure, whatsappNumbers } from "@/lib/whatsapp-numbers";
import type { MessageTemplate } from "@clinica/core/lib/meta/whatsapp";

// The clinic's own WhatsApp numbers and its Meta templates: apps/api/src/modules/whatsapp.
// The platform console's twins are in platformWhatsapp.ts.

const numbers = whatsappNumbers("whatsapp/numbers", () =>
  revalidatePath("/admin/whatsapp/configuration")
);

export async function listTemplatesAction() {
  const res = await api.get<MessageTemplate[]>("whatsapp/templates");
  return res.ok ? { ok: true as const, templates: res.data } : whatsappFailure(res);
}

/** Links a phone: `configId` null attaches a new number, else re-links that one. */
export async function startEvolutionAction(
  configId: string | null,
  phone?: string,
  /** New numbers: the branch it belongs to (null = clinic-level). */
  branchId?: string | null
) {
  return numbers.start(configId, phone, branchId);
}

export async function getEvolutionStatusAction(configId: string) {
  return numbers.status(configId);
}

export async function syncEvolutionHistoryAction(configId: string, mode: "fresh" | "resume") {
  return numbers.sync(configId, mode);
}

export async function stopEvolutionHistoryAction(configId: string) {
  return numbers.stopSync(configId);
}

/** Logs the phone out; its conversations stay in the inbox. */
export async function disconnectEvolutionAction(configId: string) {
  return numbers.disconnect(configId);
}

/** Deletes a WhatsApp Web number for good, with its conversations. */
export async function deleteEvolutionNumberAction(configId: string) {
  return numbers.remove(configId);
}

/** Makes one of the clinic's numbers its main number. */
export async function setPrimaryNumberAction(configId: string) {
  return numbers.setPrimary(configId);
}

/** What deleting a number would delete (for the confirm popup). */
export async function getNumberRemovalImpactAction(configId: string) {
  return numbers.impact(configId);
}

/** Moves a number to a branch, or makes it clinic-level (branchId null). */
export async function setNumberBranchAction(configId: string, branchId: string | null) {
  return numbers.setBranch(configId, branchId);
}
