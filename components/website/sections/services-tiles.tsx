"use client";

import { t, type Background } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { rise, specialtyIcon, useBackground } from "../parts";
import { useSite, A } from "../site-root";
import {
  Photo,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  featureFirst: boolean;
  featureImage: string | null;
  featureBackground: Background;
  showDescriptions: boolean;
}

/** Stretches the last tile over the cells left empty in its row. */
function fillRow(cells: number): string {
  const phone = cells % 2 ? "col-span-2" : "col-span-1";
  const wide = ["lg:col-span-1", "lg:col-span-4", "lg:col-span-3", "lg:col-span-2"][cells % 4];
  return `${phone} ${wide}`;
}

function TilesServices({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const feature = useBackground(c.featureBackground);
  const total = data.specialties.length;
  const lastTile = fillRow(total + (c.featureFirst ? 3 : 0));

  return (
    <Section id="services" config={c}>
      <SectionHead config={c} />
      <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {data.specialties.map((s, i) => {
          const Icon = specialtyIcon(s.icon);
          const featured = c.featureFirst && i === 0;
          return (
            <li
              key={s.id}
              className={cn(
                "site-rise",
                featured ? "col-span-2 row-span-2" : i === total - 1 && lastTile
              )}
              style={rise(i)}
            >
              <A
                href="#book"
                {...(featured ? feature : {})}
                className={cn(
                  "group relative isolate flex h-full flex-col overflow-hidden p-5 transition-colors [transition-duration:var(--motion-fast)] lg:p-6",
                  featured
                    ? "min-h-[300px] justify-end"
                    : "min-h-[168px] justify-between gap-6 border border-border bg-surface hover:border-brand-ink"
                )}
                style={{ ...(featured ? feature.style : {}), borderRadius: c.radius }}
              >
                {featured && c.featureImage && (
                  <Frame
                    view={c.imageView}
                    sizing={false}
                    as="span"
                    className="absolute inset-0 -z-10"
                  >
                    <Photo src={c.featureImage} />
                    <span className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/10" />
                  </Frame>
                )}
                <Icon
                  className={cn("text-brand-ink", featured ? "mb-4 size-12" : "size-8")}
                  strokeWidth={1.5}
                />
                <span>
                  <span
                    className={cn(
                      "site-heading block text-heading group-hover:underline group-hover:underline-offset-4",
                      featured ? "text-[length:var(--step-4)]" : "text-[length:var(--step-1)]"
                    )}
                  >
                    <bdi>{t(s.name, locale)}</bdi>
                  </span>
                  {c.showDescriptions && (
                    <span className={cn("mt-1 block", !featured && "text-muted-foreground")}>
                      {t(s.description, locale)}
                    </span>
                  )}
                </span>
              </A>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export const tilesServices = defineDesign<Config>({
  id: "services-tiles",
  name: "شبكة التخصصات",
  description: "كل تخصص في مربع، وأول تخصص كبير بصورة. اختره لإبراز التخصص الأهم وسط بقية الأقسام.",
  needs: "specialties",
  uses: ["specialties"],
  Component: TilesServices,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    heading: { ar: "تخصصاتنا", en: "Our specialties" },
    featureFirst: true,
    featureImage: "/landing/hero-suite.jpg",
    featureBackground: { type: "tone", tone: "gradient-deep" },
    showDescriptions: true,
  },
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض صورة البطاقة البارزة",
      description: "ملاءمة الصورة ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
      sizing: false,
      image: "featureImage",
      when: { key: "featureFirst", in: [true] },
    },
    {
      type: "boolean",
      key: "featureFirst",
      label: "تكبير أول تخصص",
      description: "الأول هو الأول في ترتيب تخصصات العيادة.",
      group: "layout",
    },
    { type: "boolean", key: "showDescriptions", label: "وصف قصير لكل تخصص", group: "content" },
    {
      type: "image",
      key: "featureImage",
      label: "صورة المربع الكبير",
      group: "content",
      when: { key: "featureFirst", in: [true] },
    },
    {
      type: "background",
      key: "featureBackground",
      label: "خلفية المربع الكبير",
      group: "style",
      when: { key: "featureFirst", in: [true] },
    },
  ]),
});
