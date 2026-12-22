"use client";

import type { ListItem } from "@/lib/website/fields";
import { t } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { ALIGN_TEXT } from "../align";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { CountUp, useCalm } from "../motion";
import { rise, useInView } from "../parts";
import { useSite } from "../site-root";
import { STAT_FIELDS } from "./kit";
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
  items: ListItem[];
  layout: "row" | "cards" | "tiles" | "rings" | "lead";
  images: { image: string | null }[];
}

function NumbersStats({ config: c }: SectionProps<Config>) {
  const { locale } = useSite();
  if (!c.items.length) return null;
  const value = (s: ListItem, cls: string) => (
    <CountUp text={t(s.value, locale)} className={cn("site-heading block text-heading", cls)} />
  );
  const label = (s: ListItem) => (
    <>
      <span className="block font-bold text-heading">{t(s.label, locale)}</span>
      {t(s.text, locale) && (
        <span className="mt-1 block text-muted-foreground">{t(s.text, locale)}</span>
      )}
    </>
  );
  const columns =
    { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" }[c.items.length] ??
    "grid-cols-2 lg:grid-cols-4";

  return (
    <Section id="stats" config={c}>
      {c.layout === "lead" ? (
        <div className="grid items-end gap-x-16 gap-y-10 lg:grid-cols-[1.1fr_1fr]">
          <div className={ALIGN_TEXT[c.align]}>
            <SectionHead config={c} stacked />
            <div className="site-rise">
              {value(
                c.items[0],
                "text-[length:clamp(4.5rem,14vw,11rem)] leading-none text-brand-ink"
              )}
              <div className="mt-3 text-[length:var(--step-1)]">{label(c.items[0])}</div>
            </div>
          </div>
          <ul className="border-t border-border">
            {c.items.slice(1).map((s, i) => (
              <li
                key={i}
                className="site-rise flex items-baseline justify-between gap-6 border-b border-border py-5"
                style={rise(i + 1)}
              >
                <div>{label(s)}</div>
                {value(s, "shrink-0 text-[length:var(--step-4)]")}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <SectionHead config={c} />
          {c.layout === "tiles" ? (
            <ul className="grid auto-rows-[minmax(180px,auto)] grid-cols-2 gap-4 lg:grid-cols-4">
              {c.items.map((s, i) => {
                const image = c.images[i]?.image;
                return (
                  <li key={i} className="contents">
                    <div
                      data-tone={(["gradient-brand", "surface", "accent", "muted"] as const)[i % 4]}
                      className="site-rise flex flex-col justify-between gap-6 p-6"
                      style={{ ...rise(i), borderRadius: c.radius }}
                    >
                      {value(s, "text-[length:var(--step-5)]")}
                      <div>{label(s)}</div>
                    </div>
                    {image && (
                      <Frame
                        view={c.imageView}
                        className={cn(
                          "site-rise overflow-hidden",
                          // Photos swap sides row by row, like a chessboard.
                          i % 4 > 1 && "lg:-order-none"
                        )}
                        style={{ ...rise(i), borderRadius: c.radius }}
                      >
                        <Photo src={image} position="50% 20%" />
                      </Frame>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul
              className={cn(
                "grid gap-y-10",
                columns,
                c.layout === "row" ? "divide-border sm:divide-x sm:rtl:divide-x-reverse" : "gap-4"
              )}
            >
              {c.items.map((s, i) => (
                <li
                  key={i}
                  className={cn(
                    "site-rise",
                    c.layout === "row" && "px-4 sm:px-8 sm:first:ps-0",
                    c.layout === "cards" && "border border-border bg-surface p-6 lg:p-8",
                    c.layout === "rings" && "flex flex-col items-center text-center",
                    c.layout !== "rings" && ALIGN_TEXT[c.align]
                  )}
                  style={{ ...rise(i), borderRadius: c.layout === "cards" ? c.radius : 0 }}
                >
                  {c.layout === "rings" ? (
                    <Ring>{value(s, "text-[length:var(--step-3)]")}</Ring>
                  ) : (
                    value(s, "mb-2 text-[length:var(--step-5)]")
                  )}
                  {label(s)}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Section>
  );
}

/** A circle that draws itself while the number inside counts. */
function Ring({ children }: { children: React.ReactNode }) {
  const { ref, "data-in-view": seen } = useInView<HTMLDivElement>();
  const calm = useCalm();
  return (
    <div ref={ref} className="relative mb-4 flex size-36 items-center justify-center">
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90 fill-none">
        <circle cx="50" cy="50" r="47" strokeWidth="2" className="stroke-border" />
        <circle
          cx="50"
          cy="50"
          r="47"
          strokeWidth="4"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={seen || calm ? 0 : 100}
          className="duration-[1600ms] stroke-brand-ink transition-[stroke-dashoffset] ease-out"
        />
      </svg>
      {children}
    </div>
  );
}

export const numbersStats = defineDesign<Config>({
  id: "stats-numbers",
  name: "أرقام تعدّ تصاعديًا",
  description:
    "أرقام العيادة تعدّ عند ظهورها: صف، بطاقات، مربعات ملونة، دوائر، أو رقم واحد ضخم. اكتب فقط ما يمكن إثباته.",
  Component: NumbersStats,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    heading: { ar: "", en: "" },
    layout: "row",
    images: [],
    items: [
      {
        value: { ar: "+١٢", en: "12+" },
        label: { ar: "سنة خبرة", en: "years of experience" },
        text: { ar: "منذ أول فرع في المعادي", en: "since the first branch in Maadi" },
      },
      {
        value: { ar: "+٢٠٬٠٠٠", en: "20,000+" },
        label: { ar: "زيارة", en: "visits" },
        text: { ar: "", en: "" },
      },
      {
        value: { ar: "٤٫٨", en: "4.8" },
        label: { ar: "متوسط التقييم", en: "average rating" },
        text: { ar: "على جوجل", en: "on Google" },
      },
      {
        value: { ar: "٣", en: "3" },
        label: { ar: "فروع", en: "branches" },
        text: { ar: "", en: "" },
      },
    ],
  },
  variants: [
    { id: "row", name: "صف واحد", config: {} },
    {
      id: "cards",
      name: "بطاقات",
      config: {
        layout: "cards",
        heading: { ar: "بالأرقام", en: "In numbers" },
        background: { type: "tone", tone: "muted" },
      },
    },
    {
      id: "tiles",
      name: "مربعات وصور",
      config: {
        layout: "tiles",
        heading: { ar: "لماذا يعود مرضانا", en: "Why patients come back" },
        images: [
          { image: "/landing/hero-suite.jpg" },
          { image: "/landing/doctor-female.jpg" },
          { image: "/landing/summary-bg.jpg" },
          { image: "/landing/doctor-male.jpg" },
        ],
      },
    },
    {
      id: "rings",
      name: "دوائر",
      config: { layout: "rings", background: { type: "tone", tone: "surface" } },
    },
    {
      id: "lead",
      name: "رقم ضخم",
      config: { layout: "lead", background: { type: "tone", tone: "gradient-deep" } },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض الصور",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
    },
    {
      type: "items",
      key: "items",
      label: "الأرقام",
      group: "content",
      max: 8,
      itemFields: [...STAT_FIELDS, { key: "text", label: "توضيح (اختياري)" }],
    },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الشكل",
      group: "layout",
      options: [
        { value: "row", label: "صف واحد" },
        { value: "cards", label: "بطاقات" },
        { value: "tiles", label: "مربعات وصور" },
        { value: "rings", label: "دوائر" },
        { value: "lead", label: "رقم ضخم" },
      ],
    },
    {
      type: "items",
      key: "images",
      label: "صور بين المربعات",
      group: "content",
      max: 8,
      itemFields: [{ key: "image", label: "الصورة", type: "image" }],
      when: { key: "layout", in: ["tiles"] },
    },
  ]),
});
