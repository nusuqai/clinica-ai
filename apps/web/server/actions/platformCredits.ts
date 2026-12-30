"use server";

import { api, route, type ApiResult } from "@/lib/api";
import { revalidatePlatform } from "@/lib/platform/revalidate";

// The units a clinic may spend, and what each action costs it: apps/api/src/modules/platform.
// Numbers are sent as typed; the API checks them.

type Saved = { ok: true } | { ok: false; message: string };

function saved(res: ApiResult<unknown>): Saved {
  if (!res.ok) return { ok: false, message: res.error };
  revalidatePlatform();
  return { ok: true };
}

export async function topUpClinicUnitsAction(input: {
  clinicId: string;
  units: string;
  note?: string;
}): Promise<Saved> {
  const { clinicId, ...body } = input;
  return saved(await api.post<unknown>(route`platform/clinics/${clinicId}/units/top-up`, body));
}

/** A correction, up or down (e.g. refunding a broken run). */
export async function adjustClinicUnitsAction(input: {
  clinicId: string;
  units: string;
  note?: string;
}): Promise<Saved> {
  const { clinicId, ...body } = input;
  return saved(await api.post<unknown>(route`platform/clinics/${clinicId}/units/adjustment`, body));
}

/** What one reply to a patient, one to the team and one campaign message each cost it. */
export async function setClinicUnitPricesAction(input: {
  clinicId: string;
  reply: string;
  staffReply: string;
  campaign: string;
}): Promise<Saved> {
  const { clinicId, ...prices } = input;
  return saved(await api.put(route`platform/clinics/${clinicId}/units/prices`, prices));
}

/** The count below which the clinic's admins are warned. */
export async function setClinicLowUnitsThresholdAction(input: {
  clinicId: string;
  threshold: string;
}): Promise<Saved> {
  return saved(
    await api.put(route`platform/clinics/${input.clinicId}/units/low-threshold`, {
      units: input.threshold,
    })
  );
}
