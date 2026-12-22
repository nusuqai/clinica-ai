"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { t, type Background, type L10n } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { SiteButton, rise, useBackground } from "../parts";
import { useSite } from "../site-root";
import { HERO_DEFAULTS, HeroHeading, Photo, Section, heroFields, type HeroConfig } from "./shared";

const LISTS = { specialty: "specialties", doctor: "doctors", branch: "branches" } as const;

interface Config extends HeroConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  image: string | null;
  imageHeight: number;
  barBackground: Background;
}

interface Choice {
  /** What the booking page calls it. */
  key: "specialty" | "doctor" | "branch";
  label: L10n;
  any: L10n;
  options: { id: string; name: L10n }[];
}

function FinderHero({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const bar = useBackground(c.barBackground);
  const [picked, setPicked] = useState<Partial<Record<Choice["key"], string>>>({});
  const query = new URLSearchParams(Object.entries(picked).filter(([, id]) => id)).toString();
  const choices: Choice[] = [
    {
      key: "specialty",
      label: { ar: "التخصص", en: "Specialty" },
      any: { ar: "كل التخصصات", en: "All specialties" },
      options: data.specialties,
    },
    {
      key: "doctor",
      label: { ar: "الطبيب", en: "Doctor" },
      any: { ar: "أي طبيب متاح", en: "Any available doctor" },
      options: data.doctors.filter((d) => !picked.specialty || d.specialtyId === picked.specialty),
    },
    {
      key: "branch",
      label: { ar: "الفرع", en: "Branch" },
      any: { ar: "أقرب فرع", en: "Nearest branch" },
      options: data.branches,
    },
  ];
  const shown = choices.filter((choice) => data[LISTS[choice.key]].length > 1);

  const button = (
    <SiteButton
      href={query ? `/book?${query}` : "#book"}
      look={c.buttonLook}
      radius={c.radius * 0.6}
      size="lg"
    >
      {t(c.buttonLabel, locale)}
    </SiteButton>
  );

  return (
    <Section config={c}>
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-16">
        <HeroHeading config={c} className="text-[length:var(--step-6)]" />
        <p className="site-rise max-w-md text-[length:var(--step-1)]" style={rise(1)}>
          {t(c.text, locale)}
        </p>
      </div>

      {c.image && (
        <Frame
          view={c.imageView}
          className="site-rise mt-10 overflow-hidden lg:mt-14"
          style={{ ...rise(2), borderRadius: c.radius, height: `min(${c.imageHeight}px, 64vw)` }}
        >
          <Photo src={c.image} />
        </Frame>
      )}

      {shown.length > 0 ? (
        <form
          {...bar}
          aria-label={locale === "ar" ? "ابحث عن موعد" : "Find a visit"}
          onSubmit={(e) => e.preventDefault()}
          className={cn(
            "relative grid gap-3 p-4 shadow-[0_16px_40px_-16px_rgb(var(--ink)/0.35)] lg:flex lg:items-end lg:p-5",
            c.image ? "mx-3 -mt-8 lg:mx-12 lg:-mt-12" : "mt-10"
          )}
          style={{ ...bar.style, borderRadius: c.radius }}
        >
          {shown.map((choice) => (
            <label key={choice.label.en} className="block flex-1">
              <span className="mb-1 block text-[length:var(--step-sm)] text-muted-foreground">
                {t(choice.label, locale)}
              </span>
              <span className="relative block">
                <select
                  value={picked[choice.key] ?? ""}
                  onChange={(e) =>
                    setPicked({
                      ...picked,
                      // The doctor chosen before may not be in this specialty.
                      ...(choice.key === "specialty" && { doctor: "" }),
                      [choice.key]: e.target.value,
                    })
                  }
                  className="h-14 w-full appearance-none truncate border border-border bg-background pe-11 ps-4 font-bold text-heading"
                  style={{ borderRadius: c.radius * 0.6 }}
                >
                  <option value="">{t(choice.any, locale)}</option>
                  {choice.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {t(o.name, locale)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              </span>
            </label>
          ))}
          {button}
        </form>
      ) : (
        <div className="mt-8">{button}</div>
      )}
    </Section>
  );
}

export const finderHero = defineDesign<Config>({
  id: "hero-finder",
  name: "ابحث عن موعدك",
  description:
    "عنوان كبير وصورة، وفوقها شريط يختار منه المريض التخصص والطبيب والفرع. اختره لمركز به أكثر من تخصص أو فرع.",
  uses: ["specialties", "doctors", "branches"],
  Component: FinderHero,
  defaults: {
    ...HERO_DEFAULTS,
    imageView: {},
    heading: { ar: "طبيبك المناسب،\nفي أقرب موعد", en: "The right doctor,\nat the nearest time" },
    text: {
      ar: "اختر التخصص والفرع، وسنعرض لك المواعيد المتاحة فعلًا اليوم وهذا الأسبوع.",
      en: "Pick a specialty and a branch to see the times that are really open today and this week.",
    },
    buttonLabel: { ar: "اعرض المواعيد", en: "Show times" },
    image: "/landing/hero-suite.jpg",
    imageHeight: 440,
    barBackground: { type: "tone", tone: "surface" },
  },
  fields: heroFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض الصورة",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
      image: "image",
    },
    { type: "image", key: "image", label: "الصورة", group: "content" },
    { type: "background", key: "barBackground", label: "خلفية شريط البحث", group: "style" },
    {
      type: "number",
      key: "imageHeight",
      label: "ارتفاع الصورة",
      group: "layout",
      min: 240,
      max: 720,
      step: 10,
      unit: "px",
      advanced: true,
    },
  ]),
});
