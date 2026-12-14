import "server-only";
import { randomBytes } from "node:crypto";
import { cache } from "react";
import { Prisma, SiteStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ClinicSummary } from "@/lib/auth";
import { readSiteDocument, siteDocument, type Locale, type SiteDocument } from "@/lib/site/schema";
import { applyTemplate, buildDocument, templateFor } from "@/lib/site/templates";
import { err, ok, type Result } from "./_result";

// A clinic's website: one row holding the draft the editor changes and the
// published snapshot visitors see, plus a version per publish for rollback.

const json = (doc: SiteDocument) => doc as unknown as Prisma.InputJsonValue;

const newPreviewToken = () => randomBytes(24).toString("base64url");

const CLINIC_SELECT = {
  id: true,
  slug: true,
  name: true,
  logoUrl: true,
  primaryColor: true,
  accentColor: true,
  kind: true,
} as const;

/** What `/` on a clinic's host serves. */
export type HomeView =
  | { view: "site"; doc: SiteDocument; description: string | null; publishedAt: Date | null }
  /** The shared landing page, kept for clinics that had it before the builder. */
  | { view: "legacy" }
  | { view: "construction" };

/**
 * Decides what a clinic's home page shows: its published site, else the old
 * shared landing page if the clinic predates the builder, else the
 * under-construction page. Cached per request (the layout asks too).
 */
export const getHomeView = cache(async (clinicId: string): Promise<HomeView> => {
  const clinic = await prisma.clinic.findUnique({
    where: { id: clinicId },
    select: {
      legacyLanding: true,
      description: true,
      site: { select: { status: true, published: true, publishedAt: true } },
    },
  });
  const doc =
    clinic?.site?.status === SiteStatus.PUBLISHED ? readSiteDocument(clinic.site.published) : null;
  if (doc) {
    return {
      view: "site",
      doc,
      description: clinic?.description ?? null,
      publishedAt: clinic?.site?.publishedAt ?? null,
    };
  }
  return clinic?.legacyLanding ? { view: "legacy" } : { view: "construction" };
});

/** The draft behind a private preview link, with the clinic it belongs to. */
export const getPreviewByToken = cache(async function getPreviewByToken(
  token: string
): Promise<{ clinic: ClinicSummary; doc: SiteDocument } | null> {
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(token)) return null;
  const site = await prisma.clinicSite.findUnique({
    where: { previewToken: token },
    select: { draft: true, clinic: { select: { ...CLINIC_SELECT, isActive: true } } },
  });
  const doc = site ? readSiteDocument(site.draft) : null;
  if (!site || !doc || !site.clinic.isActive) return null;
  const { isActive: _isActive, ...clinic } = site.clinic;
  return { clinic, doc };
});

export interface SiteState {
  id: string;
  status: SiteStatus;
  templateKey: string;
  draft: SiteDocument;
  /** The draft differs from what visitors see (or nothing is published yet). */
  hasUnpublishedChanges: boolean;
  publishedAt: Date | null;
  previewToken: string;
  updatedAt: Date;
}

/** The editor's view of a clinic's site; null when none has been started. */
export async function getSiteState(clinicId: string): Promise<SiteState | null> {
  const site = await prisma.clinicSite.findUnique({ where: { clinicId } });
  if (!site) return null;
  const draft = readSiteDocument(site.draft);
  if (!draft) return null;
  return {
    id: site.id,
    status: site.status,
    templateKey: site.templateKey,
    draft,
    hasUnpublishedChanges:
      site.status !== SiteStatus.PUBLISHED ||
      JSON.stringify(site.draft) !== JSON.stringify(site.published),
    publishedAt: site.publishedAt,
    previewToken: site.previewToken,
    updatedAt: site.updatedAt,
  };
}

/** Starts a clinic's site from a template. An existing site is left as it is. */
export async function createSite(
  clinic: Pick<ClinicSummary, "id" | "kind">,
  templateKey: string,
  locales: { default: Locale; enabled: Locale[] } = { default: "ar", enabled: ["ar"] }
): Promise<Result<SiteState>> {
  const template = templateFor(templateKey);
  if (!template || !template.kinds.includes(clinic.kind)) {
    return err("هذا القالب غير متاح لنوع هذه العيادة.");
  }
  const draft = buildDocument(template.key, clinic, locales);
  await prisma.clinicSite.upsert({
    where: { clinicId: clinic.id },
    update: {},
    create: {
      clinicId: clinic.id,
      templateKey: template.key,
      draft: json(draft),
      previewToken: newPreviewToken(),
    },
  });
  const state = await getSiteState(clinic.id);
  return state ? ok(state) : err("تعذّر إنشاء الموقع.");
}

/** Saves the editor's document as the draft. Visitors see nothing until publish. */
export async function saveDraft(clinicId: string, document: unknown): Promise<Result<SiteState>> {
  const parsed = siteDocument.safeParse(document);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return err(`بيانات الموقع غير صالحة (${issue?.path.join(".") ?? ""}): ${issue?.message ?? ""}`);
  }
  const updated = await prisma.clinicSite.updateMany({
    where: { clinicId },
    data: { draft: json(parsed.data), templateKey: parsed.data.templateKey },
  });
  if (updated.count === 0) return err("لم يُنشأ موقع لهذه العيادة بعد.");
  const state = await getSiteState(clinicId);
  return state ? ok(state) : err("تعذّر حفظ الموقع.");
}

/** Switches the draft to another template, keeping what was written. */
export async function switchTemplate(
  clinic: Pick<ClinicSummary, "id" | "kind">,
  templateKey: string
): Promise<Result<SiteState>> {
  const template = templateFor(templateKey);
  if (!template || !template.kinds.includes(clinic.kind)) {
    return err("هذا القالب غير متاح لنوع هذه العيادة.");
  }
  const state = await getSiteState(clinic.id);
  if (!state) return err("لم يُنشأ موقع لهذه العيادة بعد.");
  return saveDraft(clinic.id, applyTemplate(state.draft, template.key, clinic));
}

/** Makes the draft the live site, and records it as a version. */
export async function publishSite(clinicId: string, userId: string): Promise<Result<SiteState>> {
  const site = await prisma.clinicSite.findUnique({ where: { clinicId } });
  const draft = site ? readSiteDocument(site.draft) : null;
  if (!site || !draft) return err("لم يُنشأ موقع لهذه العيادة بعد.");
  await prisma.$transaction(async (tx) => {
    const last = await tx.clinicSiteVersion.aggregate({
      where: { siteId: site.id },
      _max: { number: true },
    });
    await tx.clinicSiteVersion.create({
      data: {
        siteId: site.id,
        clinicId,
        number: (last._max.number ?? 0) + 1,
        document: json(draft),
        createdById: userId,
      },
    });
    await tx.clinicSite.update({
      where: { id: site.id },
      data: { status: SiteStatus.PUBLISHED, published: json(draft), publishedAt: new Date() },
    });
  });
  const state = await getSiteState(clinicId);
  return state ? ok(state) : err("تعذّر نشر الموقع.");
}

/** Takes the site offline. The draft and the versions stay. */
export async function unpublishSite(clinicId: string): Promise<Result<SiteState>> {
  const updated = await prisma.clinicSite.updateMany({
    where: { clinicId },
    data: { status: SiteStatus.DRAFT },
  });
  if (updated.count === 0) return err("لم يُنشأ موقع لهذه العيادة بعد.");
  const state = await getSiteState(clinicId);
  return state ? ok(state) : err("تعذّر إلغاء النشر.");
}

export interface SiteVersionInfo {
  id: string;
  number: number;
  createdAt: Date;
  createdBy: string | null;
}

export async function listVersions(clinicId: string): Promise<SiteVersionInfo[]> {
  const versions = await prisma.clinicSiteVersion.findMany({
    where: { clinicId },
    orderBy: { number: "desc" },
    take: 30,
    select: { id: true, number: true, createdAt: true, createdById: true },
  });
  const authors = await prisma.profile.findMany({
    where: { id: { in: versions.flatMap((v) => (v.createdById ? [v.createdById] : [])) } },
    select: { id: true, fullName: true },
  });
  const name = new Map(authors.map((a) => [a.id, a.fullName]));
  return versions.map((v) => ({
    id: v.id,
    number: v.number,
    createdAt: v.createdAt,
    createdBy: v.createdById ? (name.get(v.createdById) ?? null) : null,
  }));
}

/** Brings a published version back as the draft. It goes live on the next publish. */
export async function restoreVersion(
  clinicId: string,
  versionId: string
): Promise<Result<SiteState>> {
  const version = await prisma.clinicSiteVersion.findFirst({
    where: { id: versionId, clinicId },
    select: { document: true },
  });
  const doc = version ? readSiteDocument(version.document) : null;
  if (!doc) return err("هذه النسخة غير موجودة أو لم تعد صالحة.");
  return saveDraft(clinicId, doc);
}

/** Replaces the preview link's secret, so links shared before stop working. */
export async function rotatePreviewToken(clinicId: string): Promise<Result<SiteState>> {
  const updated = await prisma.clinicSite.updateMany({
    where: { clinicId },
    data: { previewToken: newPreviewToken() },
  });
  if (updated.count === 0) return err("لم يُنشأ موقع لهذه العيادة بعد.");
  const state = await getSiteState(clinicId);
  return state ? ok(state) : err("تعذّر تجديد الرابط.");
}
