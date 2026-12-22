"use client";

import type { ImageView } from "@/lib/website/image-view";
import { t } from "@/lib/website/types";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { Container, SiteButton, rise, useBackground, useInView } from "../parts";
import { useSite } from "../site-root";
import {
  DoctorPhoto,
  HERO_DEFAULTS,
  branchNames,
  formatUnit,
  heroFields,
  type HeroConfig,
} from "./shared";

interface Config extends HeroConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  photoHeight: number;
  showFacts: boolean;
}

function DoctorHero({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const band = useBackground(c.background);
  const view = useInView<HTMLElement>();
  const doctor = data.doctors[0];
  if (!doctor) return null;

  const ar = locale === "ar";
  const facts = [
    doctor.yearsOfExperience && {
      label: ar ? "الخبرة" : "Experience",
      value: formatUnit(doctor.yearsOfExperience, "year", locale),
    },
    { label: ar ? "أكثر ما يعالجه" : "Treats most", value: t(doctor.expertise, locale) },
    { label: ar ? "مكان الكشف" : "Clinics", value: branchNames(data, doctor.branchIds, locale) },
    doctor.nextSlot && {
      label: ar ? "أقرب موعد" : "Next visit",
      value: t(doctor.nextSlot, locale),
    },
  ].filter((f): f is { label: string; value: string } => !!f && !!f.value);

  return (
    <section {...band} {...view}>
      <Container maxWidth={c.maxWidth}>
        <div className="grid lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div
            className="flex flex-col justify-center gap-5"
            style={{ paddingBlock: `min(${c.paddingY}px, 14vw)` }}
          >
            {/* The name is the headline here; a custom heading replaces it. */}
            <h1
              className={`site-heading site-rise whitespace-pre-line text-[length:calc(var(--step-6)*1.15)] ${c.headingGradient ? "site-heading-gradient" : "text-heading"}`}
            >
              {t(c.heading, locale) || t(doctor.name, locale)}
            </h1>
            <p className="site-rise text-[length:var(--step-2)] text-brand-ink" style={rise(1)}>
              {t(doctor.title, locale)}
            </p>
            <p className="site-rise max-w-lg text-[length:var(--step-1)]" style={rise(2)}>
              {t(c.text, locale) || t(doctor.bio, locale)}
            </p>
            <div className="site-rise pt-3" style={rise(3)}>
              <SiteButton href="#book" look={c.buttonLook} radius={c.radius} size="lg">
                {t(c.buttonLabel, locale)}
              </SiteButton>
            </div>
          </div>
          {/* Bleeds off the screen edge on phones and off the top on large screens. */}
          <DoctorPhoto
            view={c.imageView}
            doctor={doctor}
            className="-mx-5 md:mx-0 lg:h-full"
            style={{ height: `min(${c.photoHeight}px, 110vw)` }}
          />
        </div>
      </Container>
      {c.showFacts && facts.length > 0 && (
        <div className="border-t border-border">
          <Container maxWidth={c.maxWidth}>
            <dl className="grid sm:grid-cols-2 lg:flex lg:justify-between lg:gap-10">
              {facts.map((f) => (
                <div
                  key={f.label}
                  className="border-b border-border py-5 last:border-0 sm:border-0 lg:max-w-[300px] lg:py-8"
                >
                  <dt className="text-[length:var(--step-sm)] text-muted-foreground">{f.label}</dt>
                  <dd className="mt-1 font-bold text-heading">{f.value}</dd>
                </div>
              ))}
            </dl>
          </Container>
        </div>
      )}
    </section>
  );
}

export const doctorHero = defineDesign<Config>({
  id: "hero-doctor",
  name: "الطبيب هو العنوان",
  description:
    "اسم الطبيب بخط ضخم بجوار صورته، وتحتهما خبرته ومكانه وأقرب موعد. اختره لعيادة الطبيب الواحد.",
  needs: "doctors",
  uses: ["doctors"],
  Component: DoctorHero,
  defaults: {
    ...HERO_DEFAULTS,
    imageView: {},
    background: { type: "tone", tone: "primary" },
    photoHeight: 620,
    showFacts: true,
    radius: 12,
  },
  fields: heroFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض صورة الطبيب",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
    },
    { type: "boolean", key: "showFacts", label: "صف المعلومات أسفل الصورة", group: "content" },
    {
      type: "number",
      key: "photoHeight",
      label: "ارتفاع الصورة",
      group: "layout",
      min: 360,
      max: 860,
      step: 10,
      unit: "px",
      advanced: true,
    },
  ]).map((f) =>
    f.key === "heading" || f.key === "text"
      ? { ...f, description: "اتركه فارغًا ليأتي من ملف الطبيب." }
      : f
  ),
});
