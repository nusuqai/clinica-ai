import Link from "next/link";
import { ArrowRight, CalendarCheck, CalendarDays, FileText, ShieldCheck } from "lucide-react";
import { getHostClinic } from "@/lib/auth";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { clinicThemeCss } from "@/lib/brand-colors-server";
import { landingBody, landingDisplay } from "@/components/landing/landing-fonts";
import { HERO_PHOTO } from "@/components/landing/landing-ui";
import { THEME_INIT_SCRIPT, ThemeToggle } from "@/components/landing/theme-toggle";

// One auth shell for every host: the branding panel carries the clinic when the
// request is for a clinic's subdomain, and the platform otherwise. It wears the
// clinic site's look — fonts, colours (saved or from the logo), light / dark
// mode — so signing in feels like part of the clinic's own site.

const CLINIC_PERKS = [
  { icon: CalendarDays, title: "احجز موعدك في ثوانٍ", text: "اختر الطبيب واليوم والوقت المناسب" },
  { icon: CalendarCheck, title: "تابع مواعيدك", text: "القادمة والسابقة في مكان واحد" },
  { icon: FileText, title: "سجلك العلاجي", text: "التشخيص والروشتات بعد كل زيارة" },
];

const PLATFORM_PERKS = [
  { icon: CalendarDays, title: "حجز مواعيد فوري", text: "مع أفضل الأطباء" },
  { icon: ShieldCheck, title: "متابعة صحية مستمرة", text: "بتقنية الذكاء الاصطناعي" },
  { icon: FileText, title: "سجل طبي رقمي", text: "آمن وموثوق" },
];

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const clinic = await getHostClinic();
  const themeCss = clinic ? await clinicThemeCss(clinic) : null;
  const perks = clinic ? CLINIC_PERKS : PLATFORM_PERKS;

  return (
    <div
      className={`landing-fonts ${landingDisplay.variable} ${landingBody.variable} flex min-h-screen bg-background text-text`}
      dir="rtl"
    >
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      {themeCss && <style>{themeCss}</style>}

      {/* Branding panel — hidden on mobile */}
      <aside className="relative isolate hidden flex-col justify-between gap-10 overflow-hidden bg-primary p-10 text-white lg:flex lg:w-1/2 xl:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-32 -z-10 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.3),transparent_68%)] blur-md"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -right-24 -z-10 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.14),transparent_70%)]"
        />

        {/* Brand lockup */}
        {clinic ? (
          <Link href="/" className="flex items-center gap-4">
            <ClinicLogo
              src={clinic.logoUrl}
              name={clinic.name}
              className="h-16 w-16 rounded-[20px] shadow-[0_10px_24px_rgb(var(--brand-accent)/0.3)] ring-1 ring-accent/40"
              fallbackClassName="rounded-[20px] [&_svg]:h-7 [&_svg]:w-7"
            />
            <span className="font-heading text-2xl font-bold">{clinic.name}</span>
          </Link>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/logo.png"
            alt="Clinica AI"
            className="h-14 w-auto self-start object-contain brightness-0 invert"
          />
        )}

        {/* Welcome + photo + perks */}
        <div className="flex flex-col gap-8">
          <div>
            <div className="mb-3 flex items-center gap-2.5 font-sans text-xs font-semibold text-white/60">
              <span aria-hidden="true" className="inline-block h-px w-5 bg-accent/60" />
              {clinic ? "حسابك في العيادة" : "Clinica AI"}
            </div>
            <h2 className="text-balance font-heading text-4xl font-bold leading-tight">
              {clinic ? (
                <>
                  مرحباً بك في <span className="text-accent">{clinic.name}</span>
                </>
              ) : (
                <>
                  رعاية صحية <span className="text-accent">ذكية ومتكاملة</span>
                </>
              )}
            </h2>
            <p className="mt-3 max-w-md font-sans text-base leading-relaxed text-white/65">
              {clinic
                ? `سجّل دخولك أو أنشئ حسابك لحجز مواعيدك ومتابعة رعايتك الصحية مع ${clinic.name}.`
                : "منصة Clinica AI تجمع بين الطب والذكاء الاصطناعي لتقديم تجربة رعاية صحية استثنائية."}
            </p>
          </div>

          <div className="group overflow-hidden rounded-3xl border border-white/[0.12] bg-white/[0.05] shadow-[0_24px_48px_rgba(0,0,0,0.35)]">
            <div className="relative h-44 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element -- decorative, static asset */}
              <img
                src={HERO_PHOTO}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[linear-gradient(to_top,rgb(var(--brand-primary))_0%,rgb(var(--brand-primary)/0.35)_55%,transparent_100%)]"
              />
            </div>
            <ul className="grid grid-cols-3 divide-x divide-x-reverse divide-white/[0.08]">
              {perks.map(({ icon: Icon, title, text }) => (
                <li key={title} className="p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
                    <Icon className="h-5 w-5" />
                  </span>
                  <p className="mt-3 font-heading text-sm font-semibold">{title}</p>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-white/60">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="font-sans text-sm text-white/35">
          {clinic ? "مدعوم من ClinicaAI" : "© 2025 Clinica AI — جميع الحقوق محفوظة"}
        </p>
      </aside>

      {/* Form panel */}
      <div className="relative isolate flex w-full flex-col overflow-hidden lg:w-1/2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 -z-10 h-56 w-[28rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.16),transparent_70%)] blur-2xl"
        />
        {/* Top row: back home + theme */}
        <div className="flex items-center justify-between gap-3 px-6 pt-5 sm:px-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 font-sans text-xs font-medium text-text/70 transition-colors hover:border-accent/50 hover:text-heading"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            {clinic ? "صفحة العيادة" : "الرئيسية"}
          </Link>
          <ThemeToggle className="border-border bg-surface text-heading hover:bg-surface hover:text-accent" />
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
          <div className="w-full max-w-md">
            {/* Mobile brand lockup (the panel is hidden on small screens) */}
            {clinic && (
              <Link href="/" className="mb-6 flex items-center justify-center gap-3 lg:hidden">
                <ClinicLogo
                  src={clinic.logoUrl}
                  name={clinic.name}
                  className="h-12 w-12 rounded-2xl"
                  fallbackClassName="rounded-2xl"
                />
                <span className="font-heading text-xl font-bold text-heading">{clinic.name}</span>
              </Link>
            )}
            <div className="rounded-[26px] border border-border bg-surface p-6 shadow-[0_34px_70px_-34px_rgb(var(--brand-primary)/0.35)] sm:p-8">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
