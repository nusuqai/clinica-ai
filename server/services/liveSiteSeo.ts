import "server-only";
import type { Metadata } from "next";
import type { DayOfWeek } from "@prisma/client";
import { clinicOrigin } from "@/lib/clinic-url";
import { MANIFEST, resolveSection, type ResolvedSection } from "@/lib/website/design";
import { isFieldVisible } from "@/lib/website/fields";
import type { SiteBranch, SitePrice } from "@/lib/website/types";
import type { HostSite, LivePage } from "./liveSite";

/** What search engines and shared links read: written from the clinic's data. */

/** The one address of a website, for canonical links and the sitemap. */
export const siteOrigin = ({ clinic }: Pick<HostSite, "clinic">) => clinicOrigin(clinic.slug);

/** Arabic addresses travel encoded. */
export const absolute = (site: Pick<HostSite, "clinic">, path: string) =>
  siteOrigin(site) + encodeURI(path === "/" ? "/" : path);

/** Shortens at a word, never inside one. */
function cut(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const part = clean.slice(0, max - 1);
  return `${part.slice(0, part.lastIndexOf(" ")).replace(/[\s،,.:]+$/, "")}…`;
}

/** The first picture these sections show, in the order it is seen. */
function firstPicture(sections: ResolvedSection[]): string | null {
  for (const { design, config } of sections)
    for (const field of MANIFEST.designs[design]?.fields ?? []) {
      const value = field.type === "image" && isFieldVisible(field, config) && config[field.key];
      if (typeof value === "string" && !value.endsWith(".svg")) return value;
    }
  return null;
}

/** For a page with no picture of its own: the one people see first on the site. */
function homePicture({ site, all }: LivePage): string | null {
  const home = site.design.pages.find((p) => p.path === "/");
  return firstPicture(home?.sections.flatMap((s) => resolveSection(s, all) ?? []) ?? []);
}

const sentence = (text: string) => (/[.!؟?…]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/** The first sentence someone wrote under a heading of this page. */
function firstText({ sections }: LivePage): string | null {
  for (const { config } of sections)
    for (const key of ["text", "intro"]) {
      const text = (config[key] as { ar?: string } | undefined)?.ar;
      if (typeof text === "string" && text.length > 30) return text;
    }
  return null;
}

/** Title without the clinic's name, description and picture of any page. */
function describe(live: LivePage) {
  const { page, record, all } = live;
  const clinic = all.name.ar;
  if (record?.kind === "service") {
    const s = record.service;
    const about = s.description.ar || s.details?.ar;
    return {
      title: s.name.ar,
      description: about ? `${sentence(about)} احجز في ${clinic}.` : `${s.name.ar} في ${clinic}.`,
      image: s.imageUrl ?? all.specialties.find((x) => x.id === s.specialtyId)?.imageUrl ?? null,
    };
  }
  if (record?.kind === "doctor") {
    const d = record.doctor;
    const what = [d.title.ar, all.specialties.find((x) => x.id === d.specialtyId)?.name.ar]
      .filter(Boolean)
      .join(" ");
    return {
      title: what ? `${d.name.ar}، ${what}` : d.name.ar,
      description: `${d.name.ar}${what ? `، ${what}` : ""} في ${clinic}. ${d.expertise.ar || d.bio.ar}`,
      image: d.photoUrl,
    };
  }
  const home = page.path === "/";
  return {
    title: page.seo?.title?.ar || (home ? "" : page.title.ar),
    description:
      page.seo?.description?.ar ||
      (home
        ? all.tagline.ar || firstText(live) || `احجز موعدك في ${clinic}.`
        : `${page.title.ar} في ${clinic}. ${firstText(live) ?? all.tagline.ar}`),
    image: page.seo?.imageUrl ?? null,
  };
}

export const isHidden = ({ site, page }: Pick<LivePage, "site" | "page">) =>
  !site.publishedAt || !!page.bare || !!page.seo?.noindex || page.path === "/account";

export function pageMetadata(live: LivePage): Metadata {
  const { site, page, path, all } = live;
  const clinic = all.name.ar;
  const { title, description, image } = describe(live);
  // A title someone wrote is used as it is; the others get the clinic's name.
  const full = page.seo?.title?.ar
    ? title
    : title
      ? `${title} | ${clinic}`
      : all.tagline.ar && all.tagline.ar !== clinic
        ? cut(`${clinic} | ${all.tagline.ar}`, 70)
        : clinic;
  const text = cut(description, 160);
  const { logo, shareImage } = site.design.theme.brand;
  const picture = image ?? shareImage ?? firstPicture(live.sections) ?? homePicture(live) ?? logo;
  const url = absolute(site, path);
  return {
    title: { absolute: full },
    description: text,
    alternates: { canonical: url },
    ...(isHidden(live) && { robots: { index: false, follow: true } }),
    openGraph: {
      type: "website",
      locale: "ar_EG",
      siteName: clinic,
      url,
      title: full,
      description: text,
      ...(picture && { images: [{ url: picture, alt: title || clinic }] }),
    },
    twitter: {
      card: picture && picture !== logo ? "summary_large_image" : "summary",
      title: full,
      description: text,
      ...(picture && { images: [picture] }),
    },
  };
}

// ─── Structured data ───────────────────────────────────────────────────────────

const DAYS: Record<DayOfWeek, string> = {
  SAT: "Saturday",
  SUN: "Sunday",
  MON: "Monday",
  TUE: "Tuesday",
  WED: "Wednesday",
  THU: "Thursday",
  FRI: "Friday",
};

type Json = Record<string, unknown>;

/** Leaves out what the clinic has not filled in: an empty value is an error to Google. */
const only = (json: Json): Json =>
  Object.fromEntries(
    Object.entries(json).filter(
      ([, v]) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)
    )
  );

const offer = (price: SitePrice | null): Json | null => {
  if (!price || price.type === "after") return null;
  return price.type === "from"
    ? {
        "@type": "AggregateOffer",
        lowPrice: price.amount,
        priceCurrency: "EGP",
      }
    : { "@type": "Offer", price: price.amount, priceCurrency: "EGP" };
};

/**
 * The clinic, and what the open page is about. Ratings are left out on purpose:
 * Google does not accept a business's stars from its own website.
 */
export function structuredData(live: LivePage): Json[] {
  const { site, page, path, record, all, extras, sections } = live;
  const home = absolute(site, "/");
  const clinicId = `${home}#clinic`;
  const full = (url: string | null | undefined) =>
    url ? (url.startsWith("/") ? siteOrigin(site) + url : url) : null;

  const place = (b: SiteBranch): Json => {
    const extra = extras.branches.find((x) => x.id === b.id);
    return only({
      address: b.address.ar && {
        "@type": "PostalAddress",
        streetAddress: b.address.ar,
        addressLocality: b.name.ar,
        addressCountry: "EG",
      },
      telephone: b.phone || all.phone,
      hasMap: b.mapsUrl,
      geo: extra?.latitude != null &&
        extra.longitude != null && {
          "@type": "GeoCoordinates",
          latitude: extra.latitude,
          longitude: extra.longitude,
        },
      openingHoursSpecification: extra?.hours
        .filter((h) => !h.isClosed && h.openTime && h.closeTime)
        .map((h) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: DAYS[h.dayOfWeek],
          opens: h.openTime,
          closes: h.closeTime,
        })),
    });
  };
  const [main, ...others] = all.branches;

  const items: Json[] = [
    only({
      "@type": "MedicalClinic",
      "@id": clinicId,
      name: all.name.ar,
      description: all.tagline.ar,
      url: home,
      logo: full(site.design.theme.brand.logo),
      image: full(
        site.design.theme.brand.shareImage ?? homePicture(live) ?? site.design.theme.brand.logo
      ),
      telephone: all.phone,
      email: all.email,
      sameAs: all.socials.map((s) => s.url),
      ...(main && place(main)),
      department: others.map((b) => ({
        "@type": "MedicalClinic",
        name: `${all.name.ar}، ${b.name.ar}`,
        ...place(b),
      })),
    }),
  ];

  if (record?.kind === "doctor") {
    const d = record.doctor;
    items.push(
      only({
        "@type": "Physician",
        "@id": `${absolute(site, path)}#doctor`,
        name: d.name.ar,
        url: absolute(site, path),
        image: full(d.photoUrl),
        description: d.bio.ar || d.expertise.ar,
        parentOrganization: { "@id": clinicId },
        telephone: all.phone,
        address: main && place(main).address,
        availableService: live.data.services.slice(0, 20).map((s) => ({
          "@type": "MedicalProcedure",
          name: s.name.ar,
        })),
      })
    );
  }
  if (record?.kind === "service") {
    const s = record.service;
    items.push(
      only({
        "@type": "Service",
        "@id": `${absolute(site, path)}#service`,
        name: s.name.ar,
        url: absolute(site, path),
        description: s.description.ar || s.details?.ar,
        image: full(s.imageUrl),
        provider: { "@id": clinicId },
        areaServed: "EG",
        offers: offer(s.price),
      })
    );
  }

  // Only questions that are really on the page.
  const faq = sections.find((s) => s.design === "help-faq");
  if (faq) {
    const faqs = faq.own?.faqs ?? live.data.faqs;
    const { source, serviceId } = faq.config as { source: string; serviceId: string | null };
    const shown =
      source === "topics"
        ? faqs
        : faqs.filter(
            (f) =>
              f.serviceId ===
              (source === "service"
                ? serviceId
                : record?.kind === "service"
                  ? record.service.id
                  : null)
          );
    if (shown.length)
      items.push({
        "@type": "FAQPage",
        mainEntity: shown.map((f) => ({
          "@type": "Question",
          name: f.question.ar,
          acceptedAnswer: { "@type": "Answer", text: f.answer.ar },
        })),
      });
  }

  if (path !== "/") {
    const list = record && path.slice(0, path.lastIndexOf("/"));
    const parent = list && site.design.pages.find((p) => p.path === list);
    const trail = [
      { name: "الرئيسية", path: "/" },
      ...(parent ? [{ name: parent.title.ar, path: parent.path }] : []),
      {
        name: record
          ? (record.kind === "service" ? record.service : record.doctor).name.ar
          : page.title.ar,
        path,
      },
    ];
    items.push({
      "@type": "BreadcrumbList",
      itemListElement: trail.map((x, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: x.name,
        item: absolute(site, x.path),
      })),
    });
  }
  return items;
}
