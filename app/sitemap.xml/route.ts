import { getHostClinic } from "@/lib/auth";
import { clinicOrigin, rootOrigin } from "@/lib/clinic-url";
import { getTenantSlug } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { absolute, isHidden } from "@/server/services/liveSiteSeo";
import { getLiveWebsite } from "@/server/services/website";
import { getPublicSiteData } from "@/server/services/websiteData";

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Every page of the site on this address that search engines may show. */
export async function GET() {
  const clinic = await getHostClinic();
  if (!clinic && (await getTenantSlug())) return new Response(null, { status: 404 });

  // The published site, even for someone who is looking at a draft.
  const live = clinic && (await getLiveWebsite(clinic.id));
  let entries: { url: string; at?: Date | string }[];
  if (!clinic || !live) {
    entries = [{ url: `${clinic ? clinicOrigin(clinic.slug) : rootOrigin()}/` }];
  } else {
    const site = { clinic, ...live };
    const shown = live.design.pages.filter((page) => !isHidden({ site, page }));
    const [data, services] = await Promise.all([
      getPublicSiteData(clinic.id),
      prisma.service.findMany({
        where: { clinicId: clinic.id, isActive: true },
        select: { slug: true, updatedAt: true },
      }),
    ]);
    const changed = new Map<string, Date>([
      ...services.map((s) => [`/services/${s.slug}`, s.updatedAt] as const),
    ]);
    const published = new Date(live.publishedAt);
    entries = shown.flatMap((page) =>
      page.record
        ? (page.record === "service" ? data.services : data.doctors).flatMap(({ href }) =>
            href
              ? {
                  url: absolute(site, href),
                  // The service or the design, whichever changed last. Doctors
                  // keep no date of change, so none is claimed for them.
                  at:
                    page.record === "service"
                      ? new Date(Math.max(+published, +(changed.get(href) ?? 0)))
                      : undefined,
                }
              : []
          )
        : { url: absolute(site, page.path), at: published }
    );
  }

  const xml = entries
    .map(
      ({ url, at }) =>
        `<url><loc>${escape(url)}</loc>${at ? `<lastmod>${new Date(at).toISOString()}</lastmod>` : ""}</url>`
    )
    .join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xml}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } }
  );
}
