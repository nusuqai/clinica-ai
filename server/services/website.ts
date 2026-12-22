import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  DesignError,
  freezeDesign,
  parseDesign,
  readDesign,
  usedVariants,
} from "@/lib/website/design";
import { SAMPLE_SITES } from "@/lib/website/sites";
import type { SiteDesign } from "@/lib/website/types";
import { err, ok, type Result } from "./_result";

/**
 * A clinic's website: the draft the platform team works on, and the published
 * copies visitors see. The two never mix: publishing copies the draft.
 */

const json = (design: SiteDesign) => design as unknown as Prisma.InputJsonValue;
const siteTag = (clinicId: string) => `website:${clinicId}`;

export interface WebsiteState {
  clinic: { id: string; name: string; slug: string };
  design: SiteDesign;
  revision: number;
  previewKey: string;
  /** null = visitors see the clinic's standard page. */
  live: { number: number; publishedAt: string } | null;
  /** The draft has something visitors do not see yet. */
  changed: boolean;
}

export async function getWebsite(clinicId: string): Promise<WebsiteState | null> {
  const row = await prisma.website.findUnique({
    where: { clinicId },
    include: {
      clinic: { select: { id: true, name: true, slug: true } },
      published: { select: { number: true, publishedAt: true } },
    },
  });
  if (!row) return null;
  return {
    clinic: row.clinic,
    design: readDesign(row.draft),
    revision: row.draftRevision,
    previewKey: row.previewKey,
    live: row.published && {
      number: row.published.number,
      publishedAt: row.published.publishedAt.toISOString(),
    },
    changed: !row.published || row.draftUpdatedAt > row.published.publishedAt,
  };
}

/** Starts a website from one of the ready designs, with the clinic's own records. */
export async function createWebsite(clinicId: string, startFrom: string): Promise<Result<void>> {
  const sample = SAMPLE_SITES.find((s) => s.id === startFrom);
  if (!sample) return err("اختر تصميمًا للبداية.");
  const { id: _id, name: _name, description: _description, data: _data, ...design } = sample;
  try {
    await prisma.website.create({ data: { clinicId, draft: json(parseDesign(design)) } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return err("للعيادة موقع بالفعل.");
    throw e;
  }
  return ok(undefined);
}

const CONFLICT = "عدّل شخص آخر هذا الموقع بعد أن فتحته. أعد تحميل الصفحة لترى آخر نسخة.";

/** Saves the draft, unless someone else saved since `revision` was read. */
export async function saveDraft(
  clinicId: string,
  input: unknown,
  revision: number
): Promise<Result<{ revision: number }>> {
  let design: SiteDesign;
  try {
    design = parseDesign(input);
  } catch (e) {
    if (e instanceof DesignError) return err(e.message);
    throw e;
  }
  const { count } = await prisma.website.updateMany({
    where: { clinicId, draftRevision: revision },
    data: { draft: json(design), draftRevision: { increment: 1 }, draftUpdatedAt: new Date() },
  });
  return count ? ok({ revision: revision + 1 }) : err(CONFLICT);
}

/** Old address → new one, for every page that moved since the last published copy. */
async function saveRedirects(
  tx: Prisma.TransactionClient,
  websiteId: string,
  before: SiteDesign | null,
  after: SiteDesign
) {
  for (const page of after.pages) {
    const old = before?.pages.find((p) => p.id === page.id)?.path;
    if (old && old !== page.path) await addRedirect(tx, websiteId, old, page.path);
  }
  // An address that is a page again must open that page.
  await tx.websiteRedirect.deleteMany({
    where: { websiteId, fromPath: { in: after.pages.map((p) => p.path) } },
  });
}

/** Also turns A→B into A→C when B moves to C, so nobody is sent around twice. */
export async function addRedirect(
  tx: Prisma.TransactionClient,
  websiteId: string,
  fromPath: string,
  toPath: string
) {
  await tx.websiteRedirect.updateMany({ where: { websiteId, toPath: fromPath }, data: { toPath } });
  await tx.websiteRedirect.deleteMany({ where: { websiteId, fromPath: toPath } });
  await tx.websiteRedirect.upsert({
    where: { websiteId_fromPath: { websiteId, fromPath } },
    create: { websiteId, fromPath, toPath },
    update: { toPath },
  });
}

export async function publishWebsite(
  clinicId: string,
  revision: number,
  userId: string
): Promise<Result<{ number: number }>> {
  const result = await prisma.$transaction(async (tx) => {
    // Holds the row, so two people publishing at once get two numbers.
    await tx.$queryRaw`SELECT id FROM websites WHERE "clinicId" = ${clinicId}::uuid FOR UPDATE`;
    const site = await tx.website.findUnique({ where: { clinicId }, include: { published: true } });
    if (!site) return err("لا يوجد موقع لهذه العيادة.");
    if (site.draftRevision !== revision) return err(CONFLICT);
    let design: SiteDesign;
    try {
      design = freezeDesign(parseDesign(site.draft));
    } catch (e) {
      if (e instanceof DesignError) return err(e.message);
      throw e;
    }
    if (!design.pages.find((p) => p.path === "/")?.sections.some((s) => !s.hidden))
      return err("الصفحة الرئيسية فارغة. أضف قسمًا واحدًا على الأقل قبل النشر.");
    const last = await tx.websiteVersion.aggregate({
      where: { websiteId: site.id },
      _max: { number: true },
    });
    const version = await tx.websiteVersion.create({
      data: {
        websiteId: site.id,
        number: (last._max.number ?? 0) + 1,
        content: json(design),
        publishedById: userId,
      },
    });
    await saveRedirects(tx, site.id, site.published && readDesign(site.published.content), design);
    await tx.website.update({
      where: { id: site.id },
      data: { publishedId: version.id, logoUrl: design.theme.brand.logo },
    });
    return ok({ number: version.number });
  });
  if (result.ok) revalidateTag(siteTag(clinicId));
  return result;
}

/** Visitors get the clinic's standard page again. Draft and history stay. */
export async function unpublishWebsite(clinicId: string) {
  await prisma.website.update({ where: { clinicId }, data: { publishedId: null } });
  revalidateTag(siteTag(clinicId));
}

export interface VersionRow {
  id: string;
  number: number;
  publishedAt: string;
  by: string | null;
  live: boolean;
}

export async function listVersions(clinicId: string): Promise<VersionRow[]> {
  const rows = await prisma.websiteVersion.findMany({
    where: { website: { clinicId } },
    orderBy: { number: "desc" },
    take: 50,
    select: {
      id: true,
      number: true,
      publishedAt: true,
      publishedBy: { select: { fullName: true } },
      publishedOf: { select: { id: true } },
    },
  });
  return rows.map((v) => ({
    id: v.id,
    number: v.number,
    publishedAt: v.publishedAt.toISOString(),
    by: v.publishedBy?.fullName ?? null,
    live: !!v.publishedOf,
  }));
}

/** Copies an old version over the draft. Visitors see it only after publishing. */
export async function restoreVersion(
  clinicId: string,
  versionId: string
): Promise<Result<{ design: SiteDesign; revision: number }>> {
  const version = await prisma.websiteVersion.findFirst({
    where: { id: versionId, website: { clinicId } },
  });
  if (!version) return err("النسخة غير موجودة.");
  const design = readDesign(version.content);
  const { draftRevision } = await prisma.website.update({
    where: { clinicId },
    data: {
      draft: json(design),
      draftRevision: { increment: 1 },
      draftUpdatedAt: new Date(),
    },
    select: { draftRevision: true },
  });
  return ok({ design, revision: draftRevision });
}

export async function renewPreviewKey(clinicId: string): Promise<string> {
  const { previewKey } = await prisma.website.update({
    where: { clinicId },
    data: { previewKey: crypto.randomUUID() },
    select: { previewKey: true },
  });
  return previewKey;
}

// ─── For visitors ──────────────────────────────────────────────────────────────

export interface LiveWebsite {
  design: SiteDesign;
  redirects: Record<string, string>;
  publishedAt: string;
}

/** What visitors see, kept until the next publish. null = no website of its own. */
export async function getLiveWebsite(clinicId: string): Promise<LiveWebsite | null> {
  const saved = await unstable_cache(
    async () => {
      const site = await prisma.website.findUnique({
        where: { clinicId },
        include: { published: true, redirects: true },
      });
      if (!site?.published) return null;
      return {
        design: site.published.content,
        redirects: Object.fromEntries(site.redirects.map((r) => [r.fromPath, r.toPath])),
        publishedAt: site.published.publishedAt.toISOString(),
      };
    },
    ["website", clinicId],
    { tags: [siteTag(clinicId)] }
  )();
  // Outside the cache, so an app update reaches websites published before it.
  return saved && { ...saved, design: readDesign(saved.design) };
}

export const refreshLiveWebsite = (clinicId: string) => revalidateTag(siteTag(clinicId));

/** The draft, for whoever holds its preview link. */
export async function getDraftByKey(clinicId: string, key: string): Promise<SiteDesign | null> {
  const site = await prisma.website.findFirst({
    where: { clinicId, previewKey: key },
    select: { draft: true },
  });
  return site && readDesign(site.draft);
}

// ─── Where components are used ─────────────────────────────────────────────────

export interface VariantUse {
  clinicId: string;
  clinicName: string;
  /** In what visitors see, in the draft, or both. */
  live: boolean;
  draft: boolean;
}

/** "component/variant" → the sites that draw it, old versions left out. */
export async function variantUsage(): Promise<Record<string, VariantUse[]>> {
  const sites = await prisma.website.findMany({
    include: {
      clinic: { select: { name: true } },
      published: { select: { content: true } },
    },
  });
  const usage: Record<string, VariantUse[]> = {};
  for (const site of sites) {
    const live = new Set(site.published ? usedVariants(readDesign(site.published.content)) : []);
    const draft = new Set(usedVariants(readDesign(site.draft)));
    for (const key of new Set([...live, ...draft]))
      (usage[key] ??= []).push({
        clinicId: site.clinicId,
        clinicName: site.clinic.name,
        live: live.has(key),
        draft: draft.has(key),
      });
  }
  return usage;
}
