"use server";

import { revalidatePath } from "next/cache";
import { CampaignRecipientStatus, MarketingOptOutSource, WhatsappProvider } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPermittedContext } from "@/lib/auth";
import { createPatientMediaUploadUrl } from "@/lib/supabase/storage";
import { getClinicWhatsappCredentials } from "@/lib/meta/whatsapp-config";
import { listMessageTemplates, type MessageTemplate } from "@/lib/meta/whatsapp";
import {
  createCampaign,
  getCampaignDetail,
  listCampaignRecipients,
  previewCampaign,
  type CampaignDraft,
} from "@/server/services/campaigns/campaigns";
import {
  cancelCampaign,
  moveRecipients,
  pauseCampaign,
  resumeCampaign,
  resumeNumber,
} from "@/server/services/campaigns/lifecycle";
import { parsePastedPhones, setHomeBranch } from "@/server/services/campaigns/audience";
import { addOptOut, listOptOuts, removeOptOut } from "@/server/services/campaigns/optOut";
import { isValidPhone } from "@/lib/phone";

/**
 * Campaigns (bulk WhatsApp) — clinic dashboard actions. Everything needs the
 * `campaigns` permission; the clinic admin is responsible for what is sent
 * (no platform approval step).
 */

type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });

/** Campaign files live under <clinicId>/campaigns/ in the patient-media bucket. */
const MEDIA_FOLDER = "campaigns";
const MEDIA_MAX_BYTES = 16 * 1024 * 1024;

export async function createCampaignMediaUpload(
  mimeType: string,
  size: number
): Promise<{ ok: true; path: string; token: string; bucket: string } | Fail> {
  const ctx = await getPermittedContext("campaigns");
  if (!ctx) return fail("forbidden");
  const m = mimeType.toLowerCase();
  if (!(m.startsWith("image/") || m.startsWith("video/") || m === "application/pdf")) {
    return fail("المرفق يجب أن يكون صورة أو فيديو أو ملف PDF");
  }
  if (size > MEDIA_MAX_BYTES) return fail("حجم المرفق أكبر من 16 ميجابايت");
  try {
    const t = await createPatientMediaUploadUrl({
      clinicId: ctx.clinic.id,
      conversationId: MEDIA_FOLDER,
      mimeType,
    });
    return { ok: true, ...t };
  } catch (err) {
    console.error("[campaigns] upload url failed:", err);
    return fail("تعذر تجهيز رفع الملف");
  }
}

/** Approved templates of the official number (every page). */
export async function fetchCampaignTemplates(): Promise<
  { ok: true; templates: MessageTemplate[] } | Fail
> {
  const ctx = await getPermittedContext("campaigns");
  if (!ctx) return fail("forbidden");
  const creds = await getClinicWhatsappCredentials(ctx.clinic.id);
  if (!creds) return fail("لا يوجد رقم رسمي متصل");
  try {
    const all = await listMessageTemplates(creds.accessToken, creds.wabaId);
    // Text-only templates for now (a media header needs a file at send time).
    const usable = all.filter(
      (t) =>
        t.status === "APPROVED" &&
        (t.category === "MARKETING" || t.category === "UTILITY") &&
        (t.headerFormat === "" || t.headerFormat === "TEXT")
    );
    return { ok: true, templates: usable };
  } catch (err) {
    console.error("[campaigns] list templates failed:", err);
    return fail("تعذر جلب القوالب من Meta");
  }
}

export interface DraftInput {
  name: string;
  provider: WhatsappProvider;
  lists: { whatsappConfigId: string; conversationIds: string[]; pastedText: string }[];
  texts: string[];
  media: CampaignDraft["media"];
  template: CampaignDraft["template"];
  gapMinSec: number;
  gapMaxSec: number;
  dailyCap: number;
  hoursEnabled: boolean;
  hoursStart: string;
  hoursEnd: string;
  cooldownDays: number;
  attributionDays: number;
  appendOptOutLine: boolean;
  includeOptedOut: boolean;
  /** ISO, or null to start now. */
  scheduledAt: string | null;
}

function toDraft(clinicId: string, input: DraftInput): CampaignDraft | string {
  if (input.media && !input.media.path.startsWith(`${clinicId}/${MEDIA_FOLDER}/`))
    return "forbidden";
  const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : null;
  if (scheduledAt && Number.isNaN(scheduledAt.getTime())) return "موعد الجدولة غير صحيح";
  const int = (v: number) => (Number.isFinite(v) ? Math.round(v) : 0);
  return {
    name: input.name ?? "",
    provider: input.provider,
    lists: input.lists.map((l) => ({
      whatsappConfigId: l.whatsappConfigId,
      conversationIds: l.conversationIds,
      pastedPhones: parsePastedPhones(l.pastedText ?? "").valid,
    })),
    texts: input.texts ?? [],
    media: input.media,
    template: input.provider === WhatsappProvider.META_CLOUD ? input.template : null,
    gapMinSec: int(input.gapMinSec),
    gapMaxSec: int(input.gapMaxSec),
    dailyCap: int(input.dailyCap),
    hoursEnabled: !!input.hoursEnabled,
    hoursStart: input.hoursStart,
    hoursEnd: input.hoursEnd,
    cooldownDays: int(input.cooldownDays),
    attributionDays: int(input.attributionDays),
    appendOptOutLine: !!input.appendOptOutLine,
    includeOptedOut: !!input.includeOptedOut,
    scheduledAt,
  };
}

export async function previewCampaignAction(input: DraftInput) {
  const ctx = await getPermittedContext("campaigns");
  if (!ctx) return fail("forbidden");
  const draft = toDraft(ctx.clinic.id, input);
  if (typeof draft === "string") return fail(draft);
  try {
    const p = await previewCampaign(ctx.clinic.id, draft);
    const invalidPasted = input.lists.flatMap((l) => parsePastedPhones(l.pastedText ?? "").invalid);
    return {
      ok: true as const,
      cost: p.cost,
      perNumber: p.perNumber,
      skippedByReason: p.skippedByReason,
      duplicatesMerged: p.duplicatesMerged,
      invalidPasted: [...invalidPasted, ...p.invalidPasted].slice(0, 50),
    };
  } catch (err) {
    console.error("[campaigns] preview failed:", err);
    return fail("تعذر حساب المعاينة");
  }
}

export async function createCampaignAction(
  input: DraftInput
): Promise<{ ok: true; campaignId: string } | { ok: false; errors: string[] }> {
  const ctx = await getPermittedContext("campaigns");
  if (!ctx) return { ok: false, errors: ["لا تملك صلاحية الحملات"] };
  const draft = toDraft(ctx.clinic.id, input);
  if (typeof draft === "string") return { ok: false, errors: [draft] };
  try {
    const res = await createCampaign(ctx.clinic.id, ctx.user.id, draft);
    if (res.ok) revalidatePath("/admin/campaigns");
    return res;
  } catch (err) {
    console.error("[campaigns] create failed:", err);
    return { ok: false, errors: ["تعذر إنشاء الحملة"] };
  }
}

async function ownCampaign(campaignId: string) {
  const ctx = await getPermittedContext("campaigns");
  if (!ctx) return null;
  const c = await prisma.campaign.findFirst({
    where: { id: campaignId, clinicId: ctx.clinic.id },
    select: { id: true, provider: true },
  });
  return c ? { ctx, campaign: c } : null;
}

export async function campaignControlAction(
  campaignId: string,
  action: "pause" | "resume" | "cancel"
): Promise<{ ok: true } | Fail> {
  const own = await ownCampaign(campaignId);
  if (!own) return fail("forbidden");
  if (action === "pause") await pauseCampaign(campaignId);
  else if (action === "resume") await resumeCampaign(campaignId);
  else await cancelCampaign(campaignId);
  revalidatePath(`/admin/campaigns/${campaignId}`);
  revalidatePath("/admin/campaigns");
  return { ok: true };
}

export async function resumeNumberAction(
  campaignId: string,
  configId: string
): Promise<{ ok: true } | Fail> {
  const own = await ownCampaign(campaignId);
  if (!own) return fail("forbidden");
  await resumeNumber(campaignId, configId);
  revalidatePath(`/admin/campaigns/${campaignId}`);
  return { ok: true };
}

export async function moveRecipientsAction(
  campaignId: string,
  fromConfigId: string,
  toConfigId: string
): Promise<{ ok: true; moved: number } | Fail> {
  const own = await ownCampaign(campaignId);
  if (!own) return fail("forbidden");
  if (fromConfigId === toConfigId) return fail("اختر رقماً آخر");
  const target = await prisma.whatsappConfig.findFirst({
    where: {
      id: toConfigId,
      clinicId: own.ctx.clinic.id,
      provider: own.campaign.provider,
      unlinkedAt: null,
    },
    select: { id: true },
  });
  if (!target) return fail("الرقم غير متاح لهذه الحملة");
  const moved = await moveRecipients({ campaignId, fromConfigId, toConfigId, recipientIds: null });
  revalidatePath(`/admin/campaigns/${campaignId}`);
  return { ok: true, moved };
}

export async function campaignDetailAction(campaignId: string) {
  const ctx = await getPermittedContext("campaigns");
  if (!ctx) return null;
  return getCampaignDetail(ctx.clinic.id, campaignId);
}

export async function campaignRecipientsAction(
  campaignId: string,
  filter: {
    status?: CampaignRecipientStatus | null;
    whatsappConfigId?: string | null;
    query?: string | null;
    page?: number;
  }
) {
  const ctx = await getPermittedContext("campaigns");
  if (!ctx) return null;
  return listCampaignRecipients(ctx.clinic.id, campaignId, filter);
}

// ─── Opted-out list ──────────────────────────────────────────────────────────

export async function listOptOutsAction(query?: string) {
  const ctx = await getPermittedContext("campaigns");
  if (!ctx) return [];
  const rows = await listOptOuts(ctx.clinic.id, query);
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}

export async function addOptOutsAction(
  text: string
): Promise<{ ok: true; added: number; invalid: string[] } | Fail> {
  const ctx = await getPermittedContext("campaigns");
  if (!ctx) return fail("forbidden");
  const { valid, invalid } = parsePastedPhones(text);
  let added = 0;
  for (const phone of valid) {
    if (!isValidPhone(phone)) continue;
    if (
      await addOptOut({
        clinicId: ctx.clinic.id,
        address: phone,
        source: MarketingOptOutSource.STAFF,
        createdById: ctx.user.id,
      })
    )
      added++;
  }
  revalidatePath("/admin/campaigns/opt-outs");
  return { ok: true, added, invalid };
}

export async function removeOptOutAction(address: string): Promise<{ ok: true } | Fail> {
  const ctx = await getPermittedContext("campaigns");
  if (!ctx) return fail("forbidden");
  await removeOptOut(ctx.clinic.id, address);
  revalidatePath("/admin/campaigns/opt-outs");
  return { ok: true };
}

// ─── Home branch (patient page) ──────────────────────────────────────────────

export async function setHomeBranchAction(
  profileId: string,
  branchId: string | null
): Promise<{ ok: true } | Fail> {
  const ctx = await getPermittedContext("patients");
  if (!ctx) return fail("forbidden");
  const ok = await setHomeBranch(ctx.clinic.id, profileId, branchId);
  return ok ? { ok: true } : fail("تعذر حفظ الفرع");
}
