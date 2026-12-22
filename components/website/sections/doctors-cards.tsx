"use client";

import { bookLink } from "@/lib/website/links";
import { Fragment, type CSSProperties } from "react";
import { t, type SiteDoctor } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Slider } from "../carousel";
import { Deck } from "../deck";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { BUTTON_LOOKS, SiteButton, rise, type ButtonLook } from "../parts";
import { useSite } from "../site-root";
import {
  DoctorPhoto,
  NextSlot,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
  PANEL_DEFAULTS,
  PANEL_FIELDS,
  type PanelConfig,
  RecordName,
} from "./shared";

interface Config extends SectionConfig, PanelConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  layout: "grid" | "slider" | "deck";
  columns: number;
  showExpertise: boolean;
  showNextVisit: boolean;
  buttonLook: ButtonLook;
}

function CardsDoctors({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const deck = c.layout === "deck";
  const slider = c.layout === "slider" || deck;
  const card = (d: SiteDoctor) => (
    <div
      className={cn(
        slider
          ? "flex h-full flex-col"
          : "grid grid-cols-[38%_1fr] gap-x-5 sm:flex sm:h-full sm:flex-col",
        deck && "border border-border bg-surface p-4"
      )}
      style={deck ? { borderRadius: c.radius * 1.4 } : undefined}
    >
      <DoctorPhoto
        view={c.imageView}
        doctor={d}
        className={cn(deck ? "aspect-[5/4]" : "aspect-[4/5]", !slider && "self-start sm:self-auto")}
        style={{ borderRadius: c.radius }}
      />
      {/* Beside the photo on phones, so four doctors are not four screens. */}
      <div className={cn("flex flex-col sm:mt-5 sm:flex-1", slider && "mt-5 flex-1")}>
        <h3 className="site-heading text-[length:var(--step-2)] text-heading">
          <RecordName record={d} />
        </h3>
        <p className="text-brand-ink">{t(d.title, locale)}</p>
        {c.showExpertise && <p className="mt-2 text-muted-foreground">{t(d.expertise, locale)}</p>}
        <div className={"mt-auto space-y-3 pt-4"}>
          {c.showNextVisit && <NextSlot doctor={d} />}
          <SiteButton
            href={bookLink({ doctor: d.id })}
            look={c.buttonLook}
            radius={c.radius * 0.7}
            className="w-full"
          >
            {locale === "ar" ? "احجز مع الطبيب" : "Book this doctor"}
          </SiteButton>
        </div>
      </div>
    </div>
  );
  return (
    <Section id="doctors" config={c}>
      <SectionHead config={c} />
      {deck ? (
        <Deck
          label={t(c.heading, locale)}
          radius={c.radius * 1.4}
          panel={
            c.showPanel
              ? {
                  image: c.panelImage,
                  items: data.doctors.map((d) => ({
                    title: t(d.name, locale),
                    text: t(d.bio, locale),
                  })),
                }
              : undefined
          }
        >
          {data.doctors.map((d) => (
            <Fragment key={d.id}>{card(d)}</Fragment>
          ))}
        </Deck>
      ) : slider ? (
        <Slider label={t(c.heading, locale)} itemWidth="min(70vw, 290px)">
          {data.doctors.map((d) => (
            <Fragment key={d.id}>{card(d)}</Fragment>
          ))}
        </Slider>
      ) : (
        <ul
          className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
          style={{ "--cols": c.columns } as CSSProperties}
        >
          {data.doctors.map((d, i) => (
            <li key={d.id} className="site-rise" style={rise(i)}>
              {card(d)}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export const cardsDoctors = defineDesign<Config>({
  id: "doctors-cards",
  name: "صور الأطباء",
  description:
    "صورة كبيرة لكل طبيب وتحتها تخصصه وأقرب موعد وزر حجزه. اختره عندما تتوفر صور جيدة للأطباء.",
  needs: "doctors",
  uses: ["doctors"],
  Component: CardsDoctors,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    ...PANEL_DEFAULTS,
    layout: "grid",
    heading: { ar: "أطباؤنا", en: "Our doctors" },
    intro: {
      ar: "اختر طبيبك واحجز معه مباشرة.",
      en: "Choose your doctor and book with them directly.",
    },
    columns: 4,
    showExpertise: true,
    showNextVisit: true,
    buttonLook: "soft",
  },
  variants: [
    { id: "grid", name: "شبكة صور", config: {} },
    { id: "slider", name: "سلايدر صور", config: { layout: "slider" } },
    { id: "deck", name: "كروت متراكبة", config: { layout: "deck" } },
  ],
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض صور الأطباء",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
    },
    ...PANEL_FIELDS,
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "طريقة العرض",
      group: "layout",
      options: [
        { value: "grid", label: "شبكة" },
        { value: "slider", label: "سلايدر" },
        { value: "deck", label: "كروت متراكبة" },
      ],
    },
    { type: "boolean", key: "showExpertise", label: "مجالات الخبرة", group: "content" },
    { type: "boolean", key: "showNextVisit", label: "أقرب موعد", group: "content" },
    {
      type: "number",
      key: "columns",
      label: "عدد الأطباء في الصف",
      description: "على الكمبيوتر.",
      group: "layout",
      min: 2,
      max: 5,
      when: { key: "layout", in: ["grid"] },
    },
    {
      type: "select",
      key: "buttonLook",
      label: "شكل زر الحجز",
      group: "style",
      options: BUTTON_LOOKS,
    },
  ]),
});
