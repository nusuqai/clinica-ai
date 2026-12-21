"use client";

import { useEffect, useRef } from "react";
import {
  Calendar,
  Users,
  CheckCircle,
  ArrowLeft,
  Award,
  Sparkles,
  Package,
  ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { HERO_PHOTO } from "./landing-ui";

interface HeroSectionProps {
  /** Clinic logo for the brand lockup (falls back to the stethoscope tile). */
  logoUrl?: string | null;
  /** Catalog sizes — each links its row in the hero panel to its section. */
  serviceCount?: number;
  packageCount?: number;
  doctorCount: number;
  appointmentCount: number;
  isAuthenticated: boolean;
  /** When set, personalizes the hero for a specific clinic. */
  clinicName?: string;
  /**
   * Signed-in patient only: their nearest upcoming visit, pre-formatted on the
   * server. Shown as a banner so it's visible without scrolling; links down to
   * the full "my appointments" section.
   */
  nextAppointment?: { doctorName: string; when: string } | null;
  /**
   * Solo-doctor clinic: the hero presents its one doctor instead of a center.
   * doctorName is null while the admin hasn't added the doctor yet.
   */
  solo?: {
    doctorName: string | null;
    subtitle: string | null;
    yearsOfExperience: number | null;
  } | null;
}

export function HeroSection({
  logoUrl = null,
  serviceCount = 0,
  packageCount = 0,
  doctorCount,
  appointmentCount,
  isAuthenticated,
  clinicName,
  nextAppointment = null,
  solo = null,
}: HeroSectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = headingRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.style.opacity = "0";
    el.style.transform = "translateY(24px)";
    requestAnimationFrame(() => {
      el.style.transition = "opacity 0.7s ease, transform 0.7s ease";
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";
    });
  }, []);

  // Panel rows: each figure links to the section it summarizes. Solo clinic:
  // years of experience instead of a doctor count (dropped when unknown —
  // "1+ doctors" reads like an empty center).
  const rows = [
    ...(!solo
      ? [
          {
            icon: Users,
            value: `${doctorCount}+ طبيب متخصص`,
            sub: "تصفح الأطباء وتخصصاتهم",
            href: "#doctors",
          },
        ]
      : []),
    ...(solo && solo.yearsOfExperience != null
      ? [
          {
            icon: Award,
            value: `${solo.yearsOfExperience}+ سنة خبرة`,
            sub: "تعرّف على الطبيب",
            href: "#doctors",
          },
        ]
      : []),
    ...(serviceCount > 0
      ? [
          {
            icon: Sparkles,
            value: `${serviceCount} خدمة`,
            sub: "الأسعار ومدة كل خدمة قبل الحجز",
            href: "#services",
          },
        ]
      : []),
    ...(packageCount > 0
      ? [
          {
            icon: Package,
            value: `${packageCount} باقة`,
            sub: "سعر واحد وصلاحية محددة",
            href: "#packages",
          },
        ]
      : []),
    {
      icon: CheckCircle,
      value: `${appointmentCount}+ موعد مكتمل`,
      sub: "حجز إلكتروني على مدار الساعة",
      href: null,
    },
  ];

  return (
    <section className="relative overflow-hidden bg-primary" id="hero">
      {/* Background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 right-[20%] h-[520px] w-[820px] max-w-full rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.22)_0%,rgb(var(--brand-primary)/0)_70%)]"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 pb-16 pt-[148px] sm:px-6 lg:grid-cols-[7fr_5fr] lg:gap-12 lg:px-8 lg:pb-20 xl:pt-32">
        <div>
          {/* Brand lockup */}
          <div className="mb-7 inline-flex items-center gap-4 border-b border-white/10 pb-6">
            <ClinicLogo
              src={logoUrl}
              name={clinicName ?? "ClinicaAI"}
              className="h-[72px] w-[72px] rounded-[22px] shadow-[0_10px_24px_rgb(var(--brand-accent)/0.3)] ring-1 ring-accent/40"
              fallbackClassName="rounded-[22px] [&_svg]:h-8 [&_svg]:w-8"
            />
            <div>
              <div className="font-heading text-2xl font-semibold text-white sm:text-3xl">
                {clinicName ?? "منصة العيادة الذكية"}
              </div>
              <div className="mt-0.5 font-sans text-[13px] font-medium text-accent">
                {solo?.subtitle ?? "احجز موعدك أونلاين في ثوانٍ"}
              </div>
            </div>
          </div>

          {/* Main heading */}
          <h1
            ref={headingRef}
            className="text-balance font-heading text-[28px] font-medium leading-[1.24] text-white sm:text-[38px] lg:text-5xl"
          >
            احجز موعدك مع{" "}
            <span className="font-semibold text-accent">
              {solo
                ? solo.doctorName
                  ? `د. ${solo.doctorName}`
                  : (clinicName ?? "طبيبك")
                : "أفضل الأطباء"}
            </span>
          </h1>

          {/* Subheading */}
          <p className="mt-4 max-w-[620px] font-sans text-[15px] leading-relaxed text-white/75 sm:text-[17px]">
            {solo
              ? `${solo.subtitle ? `${solo.subtitle}. ` : ""}احجز موعدك في ثوانٍ واستمتع بتجربة رعاية صحية متطورة.`
              : clinicName
                ? `${clinicName} تجمعك بأطبائها المتخصصين. احجز موعدك في ثوانٍ واستمتع بتجربة رعاية صحية متطورة.`
                : "ClinicaAI تجمعك بأطباء متخصصين في مختلف التخصصات. احجز موعدك في ثوانٍ واستمتع بتجربة رعاية صحية متطورة."}
          </p>

          {/* CTA buttons */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3.5">
            <Button
              asChild
              variant="accent"
              className="group h-auto gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold shadow-[0_12px_28px_-8px_rgb(var(--brand-accent)/0.6)] transition-opacity hover:bg-accent hover:opacity-95"
            >
              <a href="#book">
                احجز موعدك الآن
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-auto gap-2 rounded-full border-white/20 bg-white/[0.04] px-6 py-3.5 text-[15px] text-white transition-colors hover:border-accent/60 hover:bg-white/[0.08] hover:text-white"
            >
              <a href="#doctors">{solo ? "عن الطبيب" : "تصفح الأطباء"}</a>
            </Button>
          </div>

          {/* Signed-in patient: their next visit, one glance from the top */}
          {nextAppointment && (
            <a
              href="#my-appointments"
              className="group mt-8 flex max-w-xl items-center gap-4 rounded-2xl border border-accent/30 bg-white/[0.06] px-5 py-4 text-start transition-colors hover:border-accent/60 hover:bg-white/10"
            >
              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[14px] bg-accent">
                <Calendar className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-sans text-xs font-medium text-accent">موعدك القادم</p>
                <p className="truncate font-heading font-semibold text-white">
                  د. {nextAppointment.doctorName}
                </p>
                <p className="truncate font-sans text-sm text-white/70">{nextAppointment.when}</p>
              </div>
              <span className="flex flex-shrink-0 items-center gap-1 font-sans text-sm font-medium text-white/80 group-hover:text-accent">
                مواعيدي
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              </span>
            </a>
          )}
        </div>

        {/* Directory panel */}
        <div className="group overflow-hidden rounded-3xl border border-white/[0.12] bg-white/[0.05] shadow-[0_24px_48px_rgba(0,0,0,0.35)]">
          {/* Clinic photo, faded into the panel */}
          <div className="relative h-[184px] overflow-hidden border-b border-white/[0.08] bg-primary">
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative, static asset */}
            <img
              src={HERO_PHOTO}
              alt=""
              aria-hidden="true"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(var(--brand-primary))_0%,rgb(var(--brand-primary)/0.35)_55%,transparent_100%)]"
            />
            <div className="absolute inset-x-5 bottom-3.5 flex items-center justify-between gap-2">
              <span className="font-heading text-[13px] font-semibold text-white">
                عيادة مجهزة بأحدث الأجهزة لراحتك
              </span>
              <span className="shrink-0 font-sans text-[11px] font-medium text-accent">
                انتقال سريع
              </span>
            </div>
          </div>
          {rows.map((row) => {
            const Icon = row.icon;
            const inner = (
              <>
                <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] border border-accent/30 bg-accent/10">
                  <Icon className="h-5 w-5 text-accent" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-heading text-lg font-bold tabular-nums text-white">
                    {row.value}
                  </div>
                  <div className="truncate font-sans text-xs text-white/75">{row.sub}</div>
                </div>
                {row.href && <ChevronLeft className="h-5 w-5 shrink-0 text-accent" />}
              </>
            );
            const cls =
              "flex items-center gap-4 border-b border-white/[0.08] px-6 py-[18px] text-start last:border-b-0";
            return row.href ? (
              <a
                key={row.value}
                href={row.href}
                className={`${cls} transition-colors hover:bg-white/[0.05]`}
              >
                {inner}
              </a>
            ) : (
              <div key={row.value} className={cls}>
                {inner}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
