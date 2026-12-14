import type { MetadataRoute } from "next";
import { getHostClinic } from "@/lib/auth";
import { clinicOrigin, rootOrigin } from "@/lib/clinic-url";
import { localePath } from "@/lib/site/seo";
import { getHomeView } from "@/server/services/site";

// Host-dependent, like `/`: a clinic's address lists that clinic's website
// (one entry per language), the root domain lists the platform's home page.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const clinic = await getHostClinic();
  if (!clinic) return [{ url: rootOrigin() }];
  const origin = clinicOrigin(clinic.slug);
  const home = await getHomeView(clinic.id);
  if (home.view === "legacy") return [{ url: origin }];
  // Nothing to index before the site is published, or when it asks not to be.
  if (home.view === "construction" || home.doc.seo.noindex) return [];
  const { doc } = home;
  const languages = Object.fromEntries(
    doc.locales.enabled.map((l) => [l, `${origin}${localePath(doc, l)}`])
  );
  return doc.locales.enabled.map((l) => ({
    url: `${origin}${localePath(doc, l)}`,
    lastModified: home.publishedAt ?? undefined,
    ...(doc.locales.enabled.length > 1 && { alternates: { languages } }),
  }));
}
