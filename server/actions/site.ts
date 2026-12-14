"use server";

import { requirePlatformAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePlatform } from "@/lib/platform/revalidate";
import { LOCALES, type Locale } from "@/lib/site/schema";
import { SITE_IMAGE_MAX_BYTES, createSiteImageUploadUrl } from "@/lib/supabase/storage";
import { err, type Result } from "@/server/services/_result";
import * as Site from "@/server/services/site";
import * as Content from "@/server/services/site-content";

// The website builder's writes. Platform admins only, for now: every action
// checks that first, and every one is scoped to the clinic id it is given.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function clinicOf(clinicId: string) {
  if (!UUID.test(clinicId)) return null;
  return prisma.clinic.findUnique({ where: { id: clinicId }, select: { id: true, kind: true } });
}

/** Runs a write as a platform admin, and turns a thrown error into a message. */
async function guarded<T>(
  clinicId: string,
  run: (
    clinic: { id: string; kind: "CENTER" | "SOLO_DOCTOR" },
    userId: string
  ) => Promise<Result<T>>,
  /** Re-render the console afterwards. Off for writes whose result the editor
      already holds (autosave, content) — they would refetch the whole tab. */
  refresh = false
): Promise<Result<T>> {
  const admin = await requirePlatformAdmin();
  const clinic = await clinicOf(clinicId);
  if (!clinic) return err("العيادة غير موجودة.");
  try {
    const result = await run(clinic, admin.id);
    if (result.ok && refresh) revalidatePlatform();
    return result;
  } catch (e) {
    console.error("website builder action failed:", e);
    return err("تعذّر تنفيذ العملية. حاول مرة أخرى.");
  }
}

function readLocales(input: { default: string; enabled: string[] }) {
  const enabled = [...new Set(input.enabled)].filter((l): l is Locale =>
    (LOCALES as readonly string[]).includes(l)
  );
  const fallback = enabled[0] ?? "ar";
  return {
    default: enabled.includes(input.default as Locale) ? (input.default as Locale) : fallback,
    enabled: enabled.length ? enabled : (["ar"] as Locale[]),
  };
}

// ─── The site ─────────────────────────────────────────────────────────────────

export async function createSiteAction(input: {
  clinicId: string;
  templateKey: string;
  locales: { default: string; enabled: string[] };
}) {
  return guarded(
    input.clinicId,
    (clinic) => Site.createSite(clinic, input.templateKey, readLocales(input.locales)),
    true
  );
}

/** Saves the editor's document as the draft (autosave). */
export async function saveSiteDraftAction(input: { clinicId: string; document: unknown }) {
  return guarded(input.clinicId, (clinic) => Site.saveDraft(clinic.id, input.document));
}

export async function switchSiteTemplateAction(input: { clinicId: string; templateKey: string }) {
  return guarded(input.clinicId, (clinic) => Site.switchTemplate(clinic, input.templateKey));
}

export async function publishSiteAction(input: { clinicId: string }) {
  return guarded(input.clinicId, (clinic, userId) => Site.publishSite(clinic.id, userId));
}

export async function unpublishSiteAction(input: { clinicId: string }) {
  return guarded(input.clinicId, (clinic) => Site.unpublishSite(clinic.id));
}

export async function restoreSiteVersionAction(input: { clinicId: string; versionId: string }) {
  return guarded(input.clinicId, (clinic) => Site.restoreVersion(clinic.id, input.versionId));
}

export async function rotateSitePreviewTokenAction(input: { clinicId: string }) {
  return guarded(input.clinicId, (clinic) => Site.rotatePreviewToken(clinic.id));
}

export async function listSiteVersionsAction(input: { clinicId: string }) {
  await requirePlatformAdmin();
  return UUID.test(input.clinicId) ? Site.listVersions(input.clinicId) : [];
}

// ─── Content ──────────────────────────────────────────────────────────────────

export async function saveFaqAction(input: { clinicId: string; faq: unknown }) {
  return guarded(input.clinicId, (clinic) => Content.saveFaq(clinic.id, input.faq));
}

export async function deleteFaqAction(input: { clinicId: string; id: string }) {
  return guarded(input.clinicId, (clinic) => Content.deleteFaq(clinic.id, input.id));
}

export async function reorderFaqsAction(input: { clinicId: string; ids: string[] }) {
  return guarded(input.clinicId, (clinic) =>
    Content.reorderFaqs(clinic.id, input.ids.filter((id) => UUID.test(id)).slice(0, 200))
  );
}

export async function saveTestimonialAction(input: { clinicId: string; testimonial: unknown }) {
  return guarded(input.clinicId, (clinic) => Content.saveTestimonial(clinic.id, input.testimonial));
}

export async function deleteTestimonialAction(input: { clinicId: string; id: string }) {
  return guarded(input.clinicId, (clinic) => Content.deleteTestimonial(clinic.id, input.id));
}

export async function setDoctorPhotoAction(input: {
  clinicId: string;
  doctorId: string;
  url: string | null;
}) {
  return guarded(input.clinicId, (clinic) =>
    Content.setDoctorPhoto(clinic.id, input.doctorId, input.url)
  );
}

export async function setServiceImageAction(input: {
  clinicId: string;
  serviceId: string;
  url: string | null;
}) {
  return guarded(input.clinicId, (clinic) =>
    Content.setServiceImage(clinic.id, input.serviceId, input.url)
  );
}

// ─── Images ───────────────────────────────────────────────────────────────────

/**
 * A signed upload slot for a website image. The browser uploads the file
 * straight to Storage, then reports it back with `recordSiteImageAction`.
 */
export async function siteImageUploadAction(input: {
  clinicId: string;
  mimeType: string;
  size: number;
}): Promise<Result<{ path: string; token: string; bucket: string; publicUrl: string }>> {
  await requirePlatformAdmin();
  const clinic = await clinicOf(input.clinicId);
  if (!clinic) return err("العيادة غير موجودة.");
  if (input.size > SITE_IMAGE_MAX_BYTES) return err("حجم الصورة كبير. الحد الأقصى 2 ميجابايت.");
  try {
    const data = await createSiteImageUploadUrl({ clinicId: clinic.id, mimeType: input.mimeType });
    return { ok: true, data };
  } catch (e) {
    return err(e instanceof Error ? e.message : "تعذّر رفع الصورة.");
  }
}

export async function recordSiteImageAction(input: {
  clinicId: string;
  path: string;
  url: string;
  width?: number;
  height?: number;
}): Promise<void> {
  await requirePlatformAdmin();
  const clinic = await clinicOf(input.clinicId);
  if (clinic) await Content.recordSiteMedia(clinic.id, input);
}
