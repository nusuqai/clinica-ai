"use server";

import { revalidatePlatform } from "@/lib/platform/revalidate";
import { requirePlatformAdmin } from "@/lib/auth";
import {
  topUpClinicUnits,
  adjustClinicUnits,
  setClinicLowUnitsThreshold,
  setClinicUnitPrices,
} from "@/server/services/aiCredit";

type ActionError = { ok: false; reason: "error"; message: string };

/** Parses a unit count. Units are indivisible, so anything fractional or
 *  non-numeric is rejected outright rather than rounded into the ledger. */
function parseUnits(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^-?\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return Number.isSafeInteger(n) ? n : null;
}

/**
 * Grant units to a clinic — the clinic-facing meter, one unit per agent reply.
 * This is how a clinic is "charged 1000 units": the platform grants them here,
 * and every answer the agent sends takes one back.
 */
export async function topUpClinicUnitsAction(input: {
  clinicId: string;
  units: string;
  note?: string;
}): Promise<{ ok: true; unitBalance: number } | ActionError> {
  const admin = await requirePlatformAdmin();
  const units = parseUnits(input.units);
  if (units === null || units <= 0) {
    return { ok: false, reason: "error", message: "عدد الوحدات يجب أن يكون رقماً صحيحاً موجباً." };
  }
  try {
    const unitBalance = await topUpClinicUnits(
      input.clinicId,
      units,
      admin.id,
      input.note?.trim() || undefined
    );
    revalidatePlatform();
    return { ok: true, unitBalance };
  } catch (err) {
    console.error("Failed to top up clinic units:", err);
    return { ok: false, reason: "error", message: "تعذر تنفيذ العملية." };
  }
}

/** Signed unit correction (may be negative) — e.g. refunding a broken run. */
export async function adjustClinicUnitsAction(input: {
  clinicId: string;
  units: string;
  note?: string;
}): Promise<{ ok: true; unitBalance: number } | ActionError> {
  const admin = await requirePlatformAdmin();
  const units = parseUnits(input.units);
  if (units === null || units === 0) {
    return { ok: false, reason: "error", message: "أدخل عدداً صحيحاً موجباً أو سالباً غير صفري." };
  }
  try {
    const unitBalance = await adjustClinicUnits(
      input.clinicId,
      units,
      admin.id,
      input.note?.trim() || undefined
    );
    revalidatePlatform();
    return { ok: true, unitBalance };
  } catch (err) {
    console.error("Failed to adjust clinic units:", err);
    return { ok: false, reason: "error", message: "تعذر تنفيذ العملية." };
  }
}

/** Parses a unit price: ≥ 0, at most two decimals (0.5, 1.25). */
function parsePrice(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(trimmed)) return null;
  return Number(trimmed);
}

/**
 * This clinic's unit prices: what one patient reply, one staff-assistant reply
 * and one campaign message each cost it. Absolute (0.5 = half a unit each).
 */
export async function setClinicUnitPricesAction(input: {
  clinicId: string;
  reply: string;
  staffReply: string;
  campaign: string;
}): Promise<{ ok: true } | ActionError> {
  await requirePlatformAdmin();
  const reply = parsePrice(input.reply);
  const staffReply = parsePrice(input.staffReply);
  const campaign = parsePrice(input.campaign);
  if (reply === null || staffReply === null || campaign === null) {
    return {
      ok: false,
      reason: "error",
      message: "السعر رقم موجب أو صفر، بحد أقصى رقمين بعد العلامة العشرية (مثل 0.5).",
    };
  }
  try {
    await setClinicUnitPrices(input.clinicId, { reply, staffReply, campaign });
    revalidatePlatform();
    return { ok: true };
  } catch (err) {
    console.error("Failed to set clinic unit prices:", err);
    return { ok: false, reason: "error", message: "تعذر تنفيذ العملية." };
  }
}

/** The unit count below which the clinic admin sees a low-balance warning. */
export async function setClinicLowUnitsThresholdAction(input: {
  clinicId: string;
  threshold: string;
}): Promise<{ ok: true; threshold: number } | ActionError> {
  await requirePlatformAdmin();
  const threshold = parseUnits(input.threshold);
  if (threshold === null || threshold < 0) {
    return { ok: false, reason: "error", message: "حد التنبيه يجب أن يكون رقماً صحيحاً غير سالب." };
  }
  try {
    await setClinicLowUnitsThreshold(input.clinicId, threshold);
    revalidatePlatform();
    return { ok: true, threshold };
  } catch (err) {
    console.error("Failed to set clinic low-units threshold:", err);
    return { ok: false, reason: "error", message: "تعذر تنفيذ العملية." };
  }
}
