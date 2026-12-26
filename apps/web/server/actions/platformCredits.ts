"use server";

import { api, route, type ApiResult } from "@/lib/api";
import { revalidatePlatform } from "@/lib/platform/revalidate";

// The AI units a clinic may spend, one per reply: apps/api/src/modules/platform. Counts
// are sent as typed; the API takes whole numbers only.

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
