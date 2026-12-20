import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import { getHostClinicOrNotFound, type ClinicSummary } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MANIFEST, resolveSection, type ResolvedSection } from "@/lib/website/design";
import { recordPage } from "@/lib/website/record";
import type { CurrentRecord, SiteData, SiteDesign, SitePage } from "@/lib/website/types";
import { getDraftByKey, getLiveWebsite } from "./website";
import { getPublicSiteData, siteDataTag } from "./websiteData";
import { mediaAlts } from "./websiteMedia";

/** The published website of the clinic whose address is open, one page at a time. */

/** Holds the key of a preview link, so every page shows the draft until it is left. */
export const PREVIEW_COOKIE = "site_preview";

export interface HostSite {
  clinic: ClinicSummary;
  design: SiteDesign;
  redirects: Record<string, string>;
  /** null = this is the draft, for someone with the preview link. */
  publishedAt: string | null;
}

/** null = the root domain, or a clinic without a website of its own. */
export const getHostSite = cache(async (): Promise<HostSite | null> => {
  const clinic = await getHostClinicOrNotFound();
  if (!clinic) return null;
  const key = (await cookies()).get(PREVIEW_COOKIE)?.value;
  const draft = key ? await getDraftByKey(clinic.id, key) : null;
  if (draft) return { clinic, design: draft, redirects: {}, publishedAt: null };
  const live = await getLiveWebsite(clinic.id);
  return live && { clinic, ...live };
});

/** What only search engines and screen readers need, apart from what is drawn. */
const getExtras = (clinicId: string) =>
  unstable_cache(
    async () => {
      const [alts, branches] = await Promise.all([
        mediaAlts(clinicId),
        prisma.branch.findMany({
          where: { clinicId, isActive: true },
          select: {
            id: true,
            latitude: true,
            longitude: true,
            hours: { select: { dayOfWeek: true, isClosed: true, openTime: true, closeTime: true } },
          },
        }),
      ]);
      return {
        alts,
        branches: branches.map((b) => ({
          ...b,
          latitude: b.latitude === null ? null : Number(b.latitude),
          longitude: b.longitude === null ? null : Number(b.longitude),
        })),
      };
    },
    ["website-extras", clinicId],
    { revalidate: 60, tags: [siteDataTag(clinicId)] }
  )();
export type SiteExtras = Awaited<ReturnType<typeof getExtras>>;

// ─── Finding a page ────────────────────────────────────────────────────────────

export interface LivePage {
  site: HostSite;
  page: SitePage;
  /** The page's own address: "/services/teeth-whitening". */
  path: string;
  record: CurrentRecord | null;
  /** Everything the clinic has. */
  all: SiteData;
  /** What this page's sections see: on a details page, only what belongs to it. */
  data: SiteData;
  sections: ResolvedSection[];
  extras: SiteExtras;
}

export type Found = { page: LivePage } | { redirect: string } | null;

/** `path` is decoded, with no slash at its end. */
export const findPage = cache(async (path: string): Promise<Found> => {
  const site = await getHostSite();
  if (!site) return null;
  const { design, clinic, redirects } = site;
  const [all, extras] = await Promise.all([getPublicSiteData(clinic.id), getExtras(clinic.id)]);
  const build = (page: SitePage, record: CurrentRecord | null, data: SiteData) => ({
    page: {
      site,
      page,
      path,
      record,
      all,
      data,
      extras,
      sections: page.sections.flatMap((s, i) => resolveSection(s, data, i) ?? []),
    },
  });

  const page = design.pages.find((p) => p.path === path && !p.record);
  if (page) return build(page, null, all);
  const details = design.pages.find((p) => p.record && path.startsWith(p.path.slice(0, -1)));
  if (details) {
    const found = recordPage(details.record!, all, path);
    if (found) return build(details, found.record, found.data);
  }
  return redirects[path] ? { redirect: redirects[path] } : null;
});

/** Header, footer and the buttons that stay on screen, with their options filled in. */
export function resolveFrame({ design }: HostSite, data: SiteData) {
  return {
    header: resolveSection(design.header, data),
    footer: resolveSection(design.footer, data),
    floating: resolveSection(design.floating, data),
    chat: resolveSection(design.chat, data),
  };
}

/** The booking steps of /book, when buttons open them over the page they are on. */
export function bookingWindow({ design }: HostSite, data: SiteData): ResolvedSection | null {
  if (design.booking !== "popup") return null;
  const steps = design.pages
    .find((p) => p.path === "/book")
    ?.sections.find((s) => s.component === "booking" && !s.hidden);
  return steps ? resolveSection(steps, data) : null;
}

const designOf = (s: ResolvedSection) => MANIFEST.designs[s.design];

export const anchorsOf = (sections: ResolvedSection[]) =>
  sections.flatMap((s) => designOf(s).anchor ?? []);

const HAS_TITLE = /^(hero|record|account)-/;
/**
 * Every page needs one main heading. Heroes and details pages bring theirs;
 * elsewhere it is the first section's, by its place. null = none can be it.
 */
export function topHeading(sections: ResolvedSection[]): number | "own" | null {
  if (sections.some((s) => HAS_TITLE.test(s.design))) return "own";
  const at = sections.findIndex(
    (s) => designOf(s).heads && (s.config.heading as { ar: string } | undefined)?.ar
  );
  return at < 0 ? null : at;
}

/** Where the patient's own pages lead back to, on a website or the standard landing page. */
export const patientLinks = async () =>
  (await getHostSite())
    ? { visits: "/account", book: "/book" }
    : { visits: "/#my-appointments", book: "/#book" };

/** Addresses a menu can open. "/services/*" is not one by itself. */
export const pagePaths = ({ design }: HostSite) =>
  design.pages.filter((p) => !p.record).map((p) => p.path);
