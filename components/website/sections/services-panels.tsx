"use client";

import { useState } from "react";
import { t, type L10n, type SiteData } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { SiteButton, rise } from "../parts";
import { useSite } from "../site-root";
import { Picture, serviceImage } from "./kit";
import {
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  specialtyOf,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  source: "specialties" | "services";
  specialtyIds: string[];
  serviceIds: string[];
  height: number;
  upright: boolean;
  buttonLabel: L10n;
  buttonHref: string;
}

function panelsOf(c: Config, data: SiteData) {
  if (c.source === "services")
    return data.services
      .filter((s) => !c.serviceIds.length || c.serviceIds.includes(s.id))
      .map((s) => ({
        id: s.id,
        name: s.name,
        text: s.description,
        image: serviceImage(data, s),
        icon: specialtyOf(data, s.specialtyId)?.icon ?? "",
      }));
  return data.specialties
    .filter((s) => !c.specialtyIds.length || c.specialtyIds.includes(s.id))
    .map((s) => ({ id: s.id, name: s.name, text: s.description, image: s.imageUrl, icon: s.icon }));
}

function PanelsServices({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const [open, setOpen] = useState(0);
  // More than six would leave each one too thin to read.
  const panels = panelsOf(c, data).slice(0, 6);
  if (!panels.length) return null;
  const at = Math.min(open, panels.length - 1);

  return (
    <Section id="services" config={c}>
      <SectionHead config={c} />
      <div
        className="site-rise flex flex-col gap-2.5 lg:h-[var(--h)] lg:flex-row"
        style={{ ...rise(1), "--h": `${c.height}px` } as React.CSSProperties}
      >
        {panels.map((p, i) => {
          const on = i === at;
          const name = t(p.name, locale);
          return (
            <div
              key={p.id}
              onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
              className={cn(
                "ease-[var(--motion-ease)] relative overflow-hidden transition-[flex-grow,height] [transition-duration:var(--motion-slow)] lg:h-auto lg:basis-0",
                on ? "h-[320px] lg:grow-[4]" : "h-[76px] lg:grow"
              )}
              style={{ borderRadius: c.radius }}
            >
              <Picture src={p.image} icon={p.icon} className="absolute inset-0" />
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-[rgb(0_0_0/0.85)] via-[rgb(0_0_0/0.35)] to-[rgb(0_0_0/0.15)]"
              />
              <button
                type="button"
                aria-expanded={on}
                onClick={() => setOpen(i)}
                className={cn(
                  "site-heading absolute inset-0 flex text-start text-[length:var(--step-1)] text-[rgb(255_255_255)]",
                  on
                    ? "items-end p-6 opacity-0"
                    : "items-center px-5 lg:items-end lg:justify-center lg:px-0 lg:pb-6"
                )}
              >
                <span
                  className={cn(
                    "whitespace-nowrap",
                    // Arabic letters join, so they are turned as a word, never stacked.
                    c.upright && "lg:rotate-180 lg:[writing-mode:vertical-rl]"
                  )}
                >
                  {name}
                </span>
              </button>
              {on && (
                <div className="site-fade pointer-events-none absolute inset-x-0 bottom-0 p-6 text-[rgb(255_255_255)] lg:p-8 [&_a]:pointer-events-auto">
                  <h3 className="site-heading text-[length:var(--step-3)]">{name}</h3>
                  <p className="mb-4 mt-1 max-w-md">{t(p.text, locale)}</p>
                  {t(c.buttonLabel, locale) && (
                    <SiteButton href={c.buttonHref} radius={c.radius * 0.7}>
                      {t(c.buttonLabel, locale)}
                    </SiteButton>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

export const panelsServices = defineDesign<Config>({
  id: "services-panels",
  name: "ألواح تتمدد",
  description:
    "صور طولية متجاورة؛ التي يشير إليها الزائر تتمدد وتعرض التفاصيل. من ٣ إلى ٦ تخصصات أو خدمات، وتحتاج صورًا جيدة.",
  needs: "specialties",
  uses: ["specialties", "services"],
  Component: PanelsServices,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "تخصصات كثيرة، ومستوى واحد", en: "Many specialties, one standard" },
    source: "specialties",
    specialtyIds: ["dental", "derma", "eyes", "kids", "bones"],
    serviceIds: [],
    height: 520,
    upright: true,
    buttonLabel: { ar: "احجز", en: "Book" },
    buttonHref: "#book",
  },
  variants: [
    { id: "specialties", name: "التخصصات", config: {} },
    {
      id: "services",
      name: "خدمات مختارة",
      config: {
        source: "services",
        serviceIds: ["implant", "whitening", "laser", "peel"],
        heading: { ar: "الأكثر طلبًا", en: "Most requested" },
        background: { type: "tone", tone: "gradient-deep" },
        upright: false,
      },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "select",
      key: "source",
      shape: true,
      label: "ماذا تعرض",
      group: "content",
      options: [
        { value: "specialties", label: "التخصصات" },
        { value: "services", label: "الخدمات" },
      ],
    },
    {
      type: "records",
      key: "specialtyIds",
      from: "specialties",
      label: "التخصصات",
      group: "content",
      when: { key: "source", in: ["specialties"] },
    },
    {
      type: "records",
      key: "serviceIds",
      from: "services",
      label: "الخدمات",
      group: "content",
      when: { key: "source", in: ["services"] },
    },
    { type: "text", key: "buttonLabel", label: "نص الزر", group: "content" },
    { type: "link", key: "buttonHref", label: "وجهة الزر", group: "content" },
    { type: "boolean", key: "upright", label: "الأسماء بالطول", group: "style" },
    {
      type: "number",
      key: "height",
      label: "ارتفاع الألواح",
      group: "layout",
      min: 320,
      max: 720,
      step: 20,
      unit: "px",
    },
  ]),
});
