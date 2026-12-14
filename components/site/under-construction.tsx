import "./site.css";
import { Role } from "@prisma/client";
import { getClinicContext, roleHome, type ClinicSummary } from "@/lib/auth";
import { isHex } from "@/lib/site/color";
import { telHref, whatsappHref } from "@/lib/site/data";
import { siteDocument, type SiteTheme } from "@/lib/site/schema";
import { siteThemeCss } from "@/lib/site/theme";
import { ui } from "@/lib/site/text";
import { loadSiteData } from "@/server/services/site-data";
import { fontFamilies } from "./site-fonts";

// What a clinic's address shows before its website is published: who this is,
// that the site is on its way, and how to reach the clinic or sign in meanwhile.

/** The neutral look a clinic's pages wear before its site is published. */
export function constructionTheme(
  clinic: Pick<ClinicSummary, "primaryColor" | "accentColor">
): SiteTheme {
  const primary = isHex(clinic.primaryColor) ? clinic.primaryColor : "#1F3A4D";
  return {
    mode: "light",
    colors: {
      background: "#F5F4F1",
      surface: "#FFFFFF",
      ink: "#2C3138",
      primary,
      accent: isHex(clinic.accentColor) ? clinic.accentColor : primary,
    },
    fontPair: "readex-tajawal",
    radius: "md",
    density: "regular",
    buttonShape: "soft",
  };
}

export async function UnderConstruction({ clinic }: { clinic: ClinicSummary }) {
  const siteTheme = constructionTheme(clinic);
  const access = await getClinicContext();
  // Someone already signed in goes on to their own place instead of signing in.
  const onward = !access
    ? { href: "/login", label: ui("login", "ar") }
    : access.role === Role.PATIENT
      ? { href: "/me", label: ui("account", "ar") }
      : { href: roleHome(access.role), label: ui("dashboard", "ar") };
  // An empty document: only the clinic's contact details are loaded.
  const doc = siteDocument.parse({
    v: 1,
    templateKey: "",
    locales: { default: "ar", enabled: ["ar"] },
    theme: siteTheme,
    sections: [],
  });
  const data = await loadSiteData(clinic, doc, "ar");
  const address = (data.branches.find((b) => b.isMain) ?? data.branches[0])?.address;
  return (
    <div className="site-root flex min-h-screen flex-col" dir="rtl" lang="ar" data-motion="none">
      <style
        dangerouslySetInnerHTML={{
          __html: siteThemeCss(siteTheme, fontFamilies(siteTheme.fontPair)),
        }}
      />
      <main className="site-container flex flex-1 flex-col justify-center py-16">
        <div className="max-w-2xl">
          <div className="mb-10 flex items-center gap-3">
            {clinic.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- logos may be SVG / ICO
              <img
                src={clinic.logoUrl}
                alt=""
                width={48}
                height={48}
                className="h-12 w-12 object-contain"
              />
            )}
            <p className="site-display text-xl font-semibold text-heading">{clinic.name}</p>
          </div>
          <h1 className="site-h1">{ui("underConstruction", "ar")}</h1>
          <p className="site-lead mt-6 text-muted-ink">{ui("underConstructionText", "ar")}</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-4 gap-y-3">
            {data.whatsapp && (
              <a
                href={whatsappHref(data.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="site-btn bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {ui("whatsapp", "ar")}
              </a>
            )}
            {data.callNumber && (
              <a
                href={telHref(data.callNumber)}
                className="site-btn border border-line text-heading hover:border-heading/40 hover:bg-tint"
              >
                <span>{ui("call", "ar")}</span>
                <span dir="ltr" className="tabular-nums">
                  {data.callNumber}
                </span>
              </a>
            )}
            <a
              href={onward.href}
              className="py-1 font-semibold text-brand underline decoration-brand/30 underline-offset-[6px] hover:decoration-brand"
            >
              {onward.label}
            </a>
          </div>
          {address && <p className="mt-12 border-t border-line pt-6 text-muted-ink">{address}</p>}
        </div>
      </main>
    </div>
  );
}
