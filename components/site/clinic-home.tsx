import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ClinicLanding } from "@/components/landing/clinic-landing";
import { LandingSkeleton } from "@/components/landing/landing-skeleton";
import type { ClinicSummary } from "@/lib/auth";
import { clinicOrigin } from "@/lib/clinic-url";
import type { Locale } from "@/lib/site/schema";
import { siteMetadata } from "@/lib/site/seo";
import { getHomeView } from "@/server/services/site";
import { SiteRenderer } from "./site-renderer";
import { UnderConstruction } from "./under-construction";

// What a clinic's own address serves: `/` (the site's main language) and
// `/ar`, `/en` (its other language, when the site has two).

/**
 * The language a URL asks for, checked against the site: null `requested` is
 * `/`. The main language lives only at `/`, so its `/xx` address redirects.
 */
function resolveLocale(
  doc: { locales: { default: Locale; enabled: Locale[] } },
  requested: Locale | null
): Locale {
  if (requested === null) return doc.locales.default;
  if (requested === doc.locales.default) redirect("/");
  if (!doc.locales.enabled.includes(requested)) notFound();
  return requested;
}

export async function clinicHomeMetadata(
  clinic: ClinicSummary,
  requested: Locale | null
): Promise<Metadata> {
  const home = await getHomeView(clinic.id);
  if (home.view === "legacy") return {};
  if (home.view === "construction") return { robots: { index: false, follow: false } };
  if (requested !== null && !home.doc.locales.enabled.includes(requested)) return {};
  return siteMetadata({
    doc: home.doc,
    locale: requested ?? home.doc.locales.default,
    origin: clinicOrigin(clinic.slug),
    clinic: { name: clinic.name, description: home.description, logoUrl: clinic.logoUrl },
  });
}

export async function ClinicHome({
  clinic,
  requested,
}: {
  clinic: ClinicSummary;
  requested: Locale | null;
}) {
  const home = await getHomeView(clinic.id);
  if (home.view !== "site") {
    // Only a published site has language addresses.
    if (requested !== null) redirect("/");
    if (home.view === "construction") return <UnderConstruction clinic={clinic} />;
    // The older landing keeps its loading skeleton; a site never streams.
    return (
      <Suspense fallback={<LandingSkeleton />}>
        <ClinicLanding clinic={clinic} />
      </Suspense>
    );
  }
  return (
    <SiteRenderer
      clinic={clinic}
      doc={home.doc}
      locale={resolveLocale(home.doc, requested)}
      origin={clinicOrigin(clinic.slug)}
    />
  );
}
