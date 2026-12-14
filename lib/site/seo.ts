import type { Metadata } from "next";
import type { SiteBranch, SiteData, SiteFaq } from "./data";
import { dirOf, type Locale, type SiteDocument } from "./schema";
import { pick, type SiteDay } from "./text";

// Search-engine data for a clinic website: page metadata and structured data.

const OG_LOCALE: Record<Locale, string> = { ar: "ar_EG", en: "en_US" };

/** The path of the site's home page in a language. */
export function localePath(doc: Pick<SiteDocument, "locales">, locale: Locale): string {
  return locale === doc.locales.default ? "/" : `/${locale}`;
}

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

export function siteMetadata(args: {
  doc: SiteDocument;
  locale: Locale;
  origin: string;
  clinic: { name: string; description: string | null; logoUrl: string | null };
}): Metadata {
  const { doc, locale, origin, clinic } = args;
  const name = pick(doc.brand.name, locale) || clinic.name;
  const tagline = pick(doc.brand.tagline, locale);
  const title = pick(doc.seo.title, locale) || (tagline ? `${name} | ${tagline}` : name);
  const description = clip(
    pick(doc.seo.description, locale) ||
      tagline ||
      clinic.description ||
      (locale === "ar"
        ? `احجز موعدك في ${name} أونلاين وتعرّف على الخدمات والأسعار ومواعيد العمل.`
        : `Book an appointment at ${name} online, and see services, prices and opening hours.`),
    300
  );
  const image = doc.seo.ogImageUrl ?? doc.brand.logoUrl ?? clinic.logoUrl ?? undefined;
  const languages = Object.fromEntries(
    doc.locales.enabled.map((l) => [l, `${origin}${localePath(doc, l)}`])
  );
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: `${origin}${localePath(doc, locale)}`,
      ...(doc.locales.enabled.length > 1 && {
        languages: { ...languages, "x-default": `${origin}/` },
      }),
    },
    robots: doc.seo.noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: "website",
      locale: OG_LOCALE[locale],
      url: `${origin}${localePath(doc, locale)}`,
      siteName: name,
      title,
      description,
      ...(image && { images: [{ url: image, alt: name }] }),
    },
    twitter: {
      card: image && doc.seo.ogImageUrl ? "summary_large_image" : "summary",
      title,
      description,
      ...(image && { images: [image] }),
    },
  };
}

const SCHEMA_DAY: Record<SiteDay, string> = {
  SATURDAY: "Saturday",
  SUNDAY: "Sunday",
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
};

function place(branch: SiteBranch) {
  return {
    ...(branch.address && {
      address: { "@type": "PostalAddress", streetAddress: branch.address, addressCountry: "EG" },
    }),
    ...(branch.latitude != null &&
      branch.longitude != null && {
        geo: { "@type": "GeoCoordinates", latitude: branch.latitude, longitude: branch.longitude },
      }),
    ...(branch.mapsUrl && { hasMap: branch.mapsUrl }),
    ...(branch.phones[0] && { telephone: branch.phones[0].number }),
    ...(branch.hours.some((h) => !h.closed && h.open && h.close) && {
      openingHoursSpecification: branch.hours
        .filter((h) => !h.closed && h.open && h.close)
        .map((h) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: SCHEMA_DAY[h.day],
          opens: h.open,
          closes: h.close,
        })),
    }),
  };
}

/** schema.org objects describing the clinic (and its FAQ, when the page has one). */
export function siteJsonLd(args: {
  data: SiteData;
  origin: string;
  path: string;
  faq: SiteFaq[];
}): Record<string, unknown>[] {
  const { data, origin, path, faq } = args;
  const url = `${origin}${path}`;
  const main = data.branches.find((b) => b.isMain) ?? data.branches[0];
  const others = data.branches.filter((b) => b !== main);
  const solo = data.soloDoctor;
  const specialties = solo?.specialty ? [solo.specialty] : data.specialties.map((s) => s.name);
  const out: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": solo ? "Physician" : "MedicalClinic",
      "@id": `${origin}/#clinic`,
      name: data.clinic.name,
      url,
      inLanguage: data.locale,
      ...(data.clinic.description && { description: clip(data.clinic.description, 500) }),
      ...(data.clinic.logoUrl && { logo: data.clinic.logoUrl, image: data.clinic.logoUrl }),
      ...(specialties.length && { medicalSpecialty: specialties }),
      ...(data.callNumber && { telephone: data.callNumber }),
      ...(main && place(main)),
      ...(data.socials.length && { sameAs: data.socials.map((s) => s.url) }),
      ...(others.length && {
        department: others.map((b) => ({ "@type": "MedicalClinic", name: b.name, ...place(b) })),
      }),
    },
  ];
  if (faq.length > 0) {
    out.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }
  return out;
}

export { dirOf };
