import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { clinicThemeCss } from "@/lib/brand-colors-server";
import { landingBody, landingDisplay } from "./landing-fonts";
import { LANDING_CONTAINER } from "./landing-ui";
import { THEME_INIT_SCRIPT, ThemeToggle } from "./theme-toggle";

// Frame for the patient's standalone pages (profile, one appointment): the
// clinic site's fonts, colours (saved or from the logo) and light / dark mode,
// with a slim brand bar — logo, theme switch and the way back home. Patients
// have no dashboard shell; these pages belong to the clinic's public side.

interface ClinicPageShellProps {
  clinic: {
    name: string;
    logoUrl: string | null;
    primaryColor: string | null;
    accentColor: string | null;
  };
  /** Back link in the bar (defaults to the clinic home page). */
  backHref?: string;
  backLabel?: string;
  children: React.ReactNode;
}

export async function ClinicPageShell({
  clinic,
  backHref = "/",
  backLabel = "الرئيسية",
  children,
}: ClinicPageShellProps) {
  const themeCss = await clinicThemeCss(clinic);
  return (
    <div
      className={`landing-fonts ${landingDisplay.variable} ${landingBody.variable} flex min-h-screen flex-col bg-background text-text`}
    >
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      {themeCss && <style>{themeCss}</style>}

      <header className="sticky top-0 z-40 border-b border-accent/15 bg-primary/95 backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(520px_120px_at_88%_-40px,rgb(var(--brand-accent)/0.22),transparent_70%)]"
        />
        <div
          className={`${LANDING_CONTAINER} relative flex h-16 items-center justify-between gap-3`}
        >
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <ClinicLogo
              src={clinic.logoUrl}
              name={clinic.name}
              className="h-10 w-10 rounded-[13px]"
              fallbackClassName="rounded-[13px]"
            />
            <span className="truncate font-heading text-lg font-semibold text-white">
              {clinic.name}
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.16] bg-white/[0.04] px-4 py-2 font-sans text-[13px] text-white transition-colors hover:border-accent/50 hover:bg-white/10"
            >
              <ArrowRight className="h-4 w-4" />
              {backLabel}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}

/**
 * Dark brand band opening a patient page: kicker, title, a line under it and
 * optional content on the end side — the same look as the clinic home hero.
 */
export function PageHero({
  kicker,
  title,
  subtitle,
  aside,
  children,
}: {
  kicker: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-primary pb-24 pt-10 text-white sm:pt-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-32 -z-10 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.28),transparent_68%)] blur-md"
      />
      <div
        className={`${LANDING_CONTAINER} flex flex-col justify-between gap-6 lg:flex-row lg:items-end`}
      >
        <div className="min-w-0">
          <div className="mb-3 flex items-center gap-2.5 font-sans text-xs font-semibold text-white/60">
            <span aria-hidden="true" className="inline-block h-px w-5 bg-accent/60" />
            {kicker}
          </div>
          <h1 className="text-balance font-heading text-[28px] font-bold leading-tight sm:text-[36px]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 font-sans text-[15px] leading-relaxed text-white/70">{subtitle}</p>
          )}
          {children}
        </div>
        {aside}
      </div>
    </section>
  );
}
