import "./site.css";
import { Role } from "@prisma/client";
import { getClinicContext, getCurrentUser, roleHome, type ClinicSummary } from "@/lib/auth";
import { completePage } from "@/lib/pagination";
import { dirOf, type Locale, type SiteDocument, type SiteSection } from "@/lib/site/schema";
import { sectionAllowed, sectionProps } from "@/lib/site/sections";
import { localePath, siteJsonLd } from "@/lib/site/seo";
import { siteThemeCss } from "@/lib/site/theme";
import { formatNumber, ui } from "@/lib/site/text";
import { publicDoctorDirectoryAction } from "@/server/actions/patient";
import { loadSiteData } from "@/server/services/site-data";
import { SiteBookingProvider } from "./booking-actions";
import { SiteFooter } from "./footer";
import { SiteHeader } from "./header";
import type { SiteCtx } from "./primitives";
import { REVEAL_INIT_SCRIPT, RevealRoot } from "./reveal-root";
import { SectionView } from "./sections";
import { faqItems } from "./sections/info";
import { LazyChat } from "./lazy-chat";
import { fontFamilies } from "./site-fonts";

// A clinic's website: one document (theme, header, sections, footer) rendered
// over the clinic's live data. Used for the published site, the private
// preview link and the editor's preview frame.

const FALLBACK_BOOKING: SiteSection = {
  id: "book",
  type: "booking",
  variant: "studio",
  hidden: false,
  tone: "surface",
  reveal: "inherit",
  navLabel: { ar: "احجز", en: "Book" },
  props: {},
};

/**
 * The sections this page shows. Booking is always on the page and always the
 * anchor `#book`: a document without one gets it before the closing call to
 * action (or last).
 */
function pageSections(doc: SiteDocument, kind: ClinicSummary["kind"]): SiteSection[] {
  const visible = doc.sections
    .filter((s) => (!s.hidden || s.type === "booking") && sectionAllowed(s.type, kind))
    .map((s) => (s.type === "booking" ? { ...s, id: "book", hidden: false } : s));
  if (visible.some((s) => s.type === "booking")) return visible;
  const last = visible[visible.length - 1];
  return last?.type === "cta"
    ? [...visible.slice(0, -1), FALLBACK_BOOKING, last]
    : [...visible, FALLBACK_BOOKING];
}

export async function SiteRenderer({
  clinic,
  doc,
  locale,
  origin,
  preview = false,
  basePath = "",
}: {
  clinic: ClinicSummary;
  doc: SiteDocument;
  locale: Locale;
  /** The site's public origin, for structured data. */
  origin: string;
  /** Rendering a draft: empty sections explain themselves, search engines stay out. */
  preview?: boolean;
  /** Path prefix of a preview page, so its language links stay inside the preview. */
  basePath?: string;
}) {
  const sections = pageSections(doc, clinic.kind);
  const isSolo = clinic.kind === "SOLO_DOCTOR";
  const [data, user, access, directory] = await Promise.all([
    loadSiteData(clinic, doc, locale),
    getCurrentUser(),
    getClinicContext(),
    // Every active doctor, once — the booking flow searches them in the browser.
    isSolo ? Promise.resolve(null) : publicDoctorDirectoryAction(),
  ]);

  const isPatient = access?.role === Role.PATIENT;
  const solo = data.soloDoctor;
  const other = doc.locales.enabled.find((l) => l !== locale) ?? null;
  const home = basePath ? `${basePath}/${locale}` : localePath(doc, locale);
  const n = (v: number) => (v > 0 ? formatNumber(v, locale) : undefined);

  const ctx: SiteCtx = {
    doc,
    data,
    locale,
    dir: dirOf(locale),
    preview,
    viewer: {
      isAuthenticated: !!user,
      isPatient,
      staffHref: access && !isPatient ? roleHome(access.role) : null,
    },
    hrefs: {
      home,
      login: "/login",
      register: "/register",
      account: "/me",
      otherLocale: other ? (basePath ? `${basePath}/${other}` : localePath(doc, other)) : null,
    },
    vars: {
      clinic: data.clinic.name,
      doctor: solo?.displayName,
      specialty: solo?.specialty || undefined,
      years: solo?.years ? formatNumber(solo.years, locale) : undefined,
      doctors: n(data.counts.doctors),
      services: n(data.counts.services),
      branches: n(data.counts.branches),
    },
    soloBooking: solo ? { id: solo.id, ...solo.booking, photo: solo.photoUrl } : null,
  };

  const faqSection = sections.find((s) => s.type === "faq");
  const jsonLd = siteJsonLd({
    data,
    origin,
    path: localePath(doc, locale),
    faq: faqSection ? faqItems(ctx, sectionProps("faq", faqSection.props)) : [],
  });

  return (
    <div
      className="site-root flex min-h-screen flex-col"
      dir={ctx.dir}
      lang={locale}
      data-motion={doc.settings.motion}
      data-template={doc.templateKey}
    >
      {/* Turns scroll reveals on before the first paint. */}
      <script dangerouslySetInnerHTML={{ __html: REVEAL_INIT_SCRIPT }} />
      <style
        dangerouslySetInnerHTML={{
          __html: siteThemeCss(doc.theme, fontFamilies(doc.theme.fontPair)),
        }}
      />
      {!preview &&
        jsonLd.map((item, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }}
          />
        ))}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        {ui("skip", locale)}
      </a>
      {preview && (
        <p className="bg-accent px-4 py-1.5 text-center text-sm font-medium text-on-accent">
          {ui("previewBanner", locale)}
        </p>
      )}
      <SiteBookingProvider
        clinic={{ name: clinic.name, logoUrl: data.clinic.logoUrl }}
        soloDoctor={ctx.soloBooking}
      >
        <SiteHeader ctx={ctx} sections={sections} />
        <main id="main" className="flex-1">
          {sections.map((section) => (
            <SectionView
              key={section.id}
              ctx={ctx}
              section={section}
              booking={{ initialDoctors: directory ? completePage(directory) : null }}
            />
          ))}
        </main>
        <SiteFooter ctx={ctx} sections={sections} />
      </SiteBookingProvider>
      {/* The assistant, for visitors and patients; the team uses the dashboard's. */}
      {(!access || isPatient) && (
        <div dir="rtl" lang="ar">
          <LazyChat guest={!user} />
        </div>
      )}
      <RevealRoot />
    </div>
  );
}
