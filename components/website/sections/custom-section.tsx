"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";
import type { ActionItem, Block, ConfigValues, ListItem } from "@/lib/website/fields";
import { t, type Background, type L10n, type SiteData } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { blockType, canEmbed } from "../blocks";
import { defineComponent, type SectionProps } from "../define";
import { EmbedContext, rise } from "../parts";
import { getSiteComponent } from "../registry";
import { useSite } from "../site-root";
import { Actions, BOOK_ACTION, StatRow, VideoCard, WHATSAPP_ACTION } from "./kit";
import { Photo, SIZE_FIELDS, Section } from "./shared";

interface Config {
  blocks: Block[];
  anchor: string;
  split: "even" | "wideStart" | "wideEnd";
  align: "start" | "center" | "end";
  background: Background;
  accentColor: string | null;
  maxWidth: number;
  paddingY: number;
  radius: number;
  gap: number;
}

const PLACES = ["start", "middle", "end"] as const;

/** Full-width pieces stand alone; the others gather into a row of columns. */
function rowsOf(blocks: Block[]): Block[][] {
  const rows: Block[][] = [];
  for (const block of blocks) {
    const last = rows.at(-1);
    if (block.place !== "full" && last && last[0].place !== "full") last.push(block);
    else rows.push([block]);
  }
  return rows;
}

function CustomSection({ config: c, data }: SectionProps<Config>) {
  if (!c.blocks.length) return <Empty />;
  return (
    <Section id={c.anchor || undefined} config={c}>
      <div className="flex flex-col" style={{ gap: c.gap }}>
        {rowsOf(c.blocks).map((row, i) => {
          if (row[0].place === "full")
            return (
              <div key={i} className="site-rise" style={rise(i)}>
                <Piece block={row[0]} data={data} radius={c.radius} />
              </div>
            );
          const columns = PLACES.filter((p) => row.some((b) => b.place === p));
          return (
            <div
              key={i}
              className={cn(
                "site-rise grid gap-x-12 gap-y-8 lg:gap-x-16",
                columns.length === 3 && "md:grid-cols-3",
                columns.length === 2 &&
                  {
                    even: "md:grid-cols-2",
                    wideStart: "md:grid-cols-[1.6fr_1fr]",
                    wideEnd: "md:grid-cols-[1fr_1.6fr]",
                  }[c.split],
                { start: "items-start", center: "items-center", end: "items-end" }[c.align]
              )}
              style={rise(i)}
            >
              {columns.map((place) => (
                <div key={place} className="flex min-w-0 flex-col gap-5">
                  {row
                    .filter((b) => b.place === place)
                    .map((b, n) => (
                      <Piece key={n} block={b} data={data} radius={c.radius} />
                    ))}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

const HEADING = {
  small: "text-[length:var(--step-2)]",
  medium: "text-[length:var(--step-4)]",
  large: "text-[length:var(--step-5)]",
};

function Piece({ block, data, radius }: { block: Block; data: SiteData; radius: number }) {
  const { locale } = useSite();
  const v = { ...blockType(block.type)?.defaults, ...block.config } as Record<string, unknown>;
  const text = (key: string) => t((v[key] ?? { ar: "", en: "" }) as L10n, locale);
  const centered = v.align === "center";

  switch (block.type) {
    case "heading":
      return (
        <h2
          className={cn(
            "site-heading whitespace-pre-line",
            HEADING[v.size as keyof typeof HEADING],
            v.gradient ? "site-heading-gradient" : "text-heading",
            centered && "text-center"
          )}
        >
          {text("text")}
        </h2>
      );
    case "text":
      return (
        <p
          className={cn(
            "max-w-2xl whitespace-pre-line",
            Boolean(v.large) && "text-[length:var(--step-1)]",
            centered && "mx-auto text-center"
          )}
        >
          {text("text")}
        </p>
      );
    case "buttons":
      return (
        <Actions
          items={v.actions as ActionItem[]}
          radius={radius}
          className={cn(centered && "justify-center")}
        />
      );
    case "image":
      return v.image ? (
        <figure>
          <div
            className="overflow-hidden"
            style={{ borderRadius: radius, aspectRatio: v.ratio as string }}
          >
            <Photo src={v.image as string} alt={text("caption")} position="50% 25%" />
          </div>
          {text("caption") && <figcaption className="mt-3">{text("caption")}</figcaption>}
        </figure>
      ) : null;
    case "video":
      return (
        <VideoCard
          video={v.video as string | null}
          poster={v.poster as string | null}
          title={text("title")}
          radius={radius}
        />
      );
    case "list":
      return (
        <ul className="space-y-3">
          {(v.items as ListItem[]).map((x, i) => (
            <li key={i} className="flex gap-3">
              <Check aria-hidden className="mt-1 size-5 shrink-0 text-brand-ink" />
              {t(x.label, locale)}
            </li>
          ))}
        </ul>
      );
    case "numbers":
      return <StatRow items={v.items as ListItem[]} />;
    case "component": {
      const component = getSiteComponent(v.component as string);
      if (!component || !canEmbed(component)) return null;
      if (component.needs && !data[component.needs].length) return null;
      const { Component, defaults } = component;
      return (
        <EmbedContext.Provider value={true}>
          <Component
            config={{ ...defaults, ...(v.config as object) } as ConfigValues}
            data={data}
          />
        </EmbedContext.Provider>
      );
    }
    default:
      return null;
  }
}

/** Only an editor ever sees this: a published page has no empty section. */
function Empty(): ReactNode {
  return (
    <div className="m-5 border-2 border-dashed border-border p-16 text-center">
      قسم فارغ. أضف أول عنصر من الإعدادات.
    </div>
  );
}

const block = (type: string, place: Block["place"], config: Record<string, unknown>): Block => ({
  type,
  place,
  config,
});

export const customSection = defineComponent<Config>({
  id: "custom-section",
  category: "custom",
  name: "قسم من تركيبك",
  description:
    "قسم تبنيه بنفسك: عناوين ونصوص وصور وفيديو وأزرار وأرقام، ومعها أي مكوّن جاهز، في عمود أو أعمدة وبأي ترتيب.",
  Component: CustomSection,
  defaults: {
    blocks: [
      block("image", "start", { image: "/landing/hero-suite.jpg", ratio: "4 / 3" }),
      block("heading", "end", {
        text: { ar: "احجز اليوم،\nوادفع على مراحل", en: "Book today,\npay in stages" },
        size: "large",
      }),
      block("text", "end", {
        text: {
          ar: "تقسيط حتى ١٢ شهرًا على الخدمات الأكبر، بدون فوائد وبعقد واضح.",
          en: "Up to 12 interest-free months on larger treatments, with a clear contract.",
        },
      }),
      block("buttons", "end", { actions: [BOOK_ACTION, WHATSAPP_ACTION] }),
    ],
    anchor: "",
    split: "even",
    align: "center",
    background: { type: "tone", tone: "surface" },
    accentColor: null,
    maxWidth: 1240,
    paddingY: 96,
    radius: 16,
    gap: 48,
  },
  variants: [
    { id: "split", name: "صورة وكلام", config: {} },
    {
      id: "mixed",
      name: "كلام ومكوّن جاهز",
      config: {
        background: { type: "tone", tone: "gradient-soft" },
        blocks: [
          block("heading", "start", {
            text: { ar: "شاهد النتيجة، ثم اسأل", en: "See results, then ask" },
          }),
          block("text", "end", {
            text: {
              ar: "حالات حقيقية وإجابات الأسئلة التي نسمعها كل يوم.",
              en: "Real cases and answers to the questions we hear daily.",
            },
          }),
          block("component", "full", {
            component: "results-cases",
            config: { heading: { ar: "", en: "" }, intro: { ar: "", en: "" }, filter: false },
          }),
          block("component", "full", {
            component: "help-faq",
            config: {
              source: "service",
              serviceId: "implant",
              heading: { ar: "أسئلة عن الزراعة", en: "Implant questions" },
            },
          }),
        ],
      },
    },
    {
      id: "columns",
      name: "ثلاثة أعمدة",
      config: {
        align: "start",
        background: { type: "tone", tone: "page" },
        blocks: (["start", "middle", "end"] as const).flatMap((place, i) => [
          block("image", place, {
            image: [
              "/landing/doctor-female.jpg",
              "/landing/summary-bg.jpg",
              "/landing/doctor-male.jpg",
            ][i],
            ratio: "4 / 3",
          }),
          block("heading", place, {
            size: "small",
            text: [
              { ar: "طبيبك لا يتغير", en: "The same doctor" },
              { ar: "منتجات مسجلة", en: "Registered products" },
              { ar: "سعر مكتوب", en: "A written price" },
            ][i],
          }),
          block("text", place, {
            large: false,
            text: [
              { ar: "من الكشف حتى آخر متابعة.", en: "From the first visit to the last follow-up." },
              { ar: "نفتح العبوة أمامك.", en: "Opened in front of you." },
              { ar: "قبل أن تبدأ، لا بعده.", en: "Before you start, not after." },
            ][i],
          }),
        ]),
      },
    },
  ],
  fields: [
    { type: "blocks", key: "blocks", label: "عناصر القسم", group: "content" },
    {
      type: "select",
      key: "anchor",
      label: "اسم القسم للروابط",
      description: "ليتمكن أي زر من الانتقال إلى هذا القسم.",
      group: "content",
      options: [
        { value: "", label: "بدون" },
        { value: "book", label: "الحجز" },
        { value: "about", label: "من نحن" },
        { value: "offers", label: "العروض" },
        { value: "contact", label: "التواصل" },
      ],
    },
    {
      type: "select",
      key: "split",
      label: "عرض العمودين",
      group: "layout",
      options: [
        { value: "even", label: "متساويان" },
        { value: "wideStart", label: "الأول أعرض" },
        { value: "wideEnd", label: "الثاني أعرض" },
      ],
    },
    {
      type: "select",
      key: "align",
      label: "محاذاة الأعمدة رأسيًا",
      group: "layout",
      options: [
        { value: "start", label: "من الأعلى" },
        { value: "center", label: "المنتصف" },
        { value: "end", label: "من الأسفل" },
      ],
    },
    {
      type: "number",
      key: "gap",
      label: "المسافة بين الصفوف",
      group: "layout",
      min: 0,
      max: 120,
      step: 4,
      unit: "px",
    },
    { type: "background", key: "background", label: "الخلفية", group: "style" },
    { type: "color", key: "accentColor", label: "لون هذا القسم", group: "style" },
    ...SIZE_FIELDS,
  ],
});
