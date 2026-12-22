"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import type { ActionItem } from "@/lib/website/fields";
import { t, type L10n } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { Marquee, Slider } from "../carousel";
import { Deck } from "../deck";
import { Lightbox } from "../motion";
import { rise } from "../parts";
import { useSite } from "../site-root";
import { Actions, WHATSAPP_ACTION } from "./kit";
import {
  Photo,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface GalleryItem {
  image: string | null;
  caption: L10n;
  group: L10n;
}

interface Config extends SectionConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  items: GalleryItem[];
  layout: "grid" | "mosaic" | "slider" | "deck" | "strip" | "strips";
  shape: "portrait" | "square" | "landscape" | "round";
  columns: "2" | "3" | "4" | "5";
  captions: "below" | "over" | "none";
  filter: boolean;
  zoom: boolean;
  actions: ActionItem[];
}

const RATIO = { portrait: "3 / 4", square: "1 / 1", landscape: "4 / 3", round: "1 / 1" };
const COLUMNS = {
  "2": "sm:grid-cols-2",
  "3": "grid-cols-2 lg:grid-cols-3",
  "4": "grid-cols-2 lg:grid-cols-4",
  "5": "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
};
const BIG = "col-span-2 row-span-2";
const WIDE = "col-span-2";
const FULL = "col-span-2 md:col-span-4";
/** How each group of up to six photos fills its rows, with no gap for any count. */
const MOSAIC = [
  [FULL],
  [WIDE, WIDE],
  [BIG, WIDE, WIDE],
  [BIG, "", "", WIDE],
  [BIG, "", "", "", ""],
  [BIG, "", "", "", "", FULL],
];
const mosaicCell = (i: number, count: number) =>
  MOSAIC[Math.min(6, count - (i - (i % 6))) - 1][i % 6];

function Gallery({ config: c }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const [group, setGroup] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const all = c.items.filter((x) => x.image);
  if (!all.length) return null;

  const groups = [...new Set(all.map((x) => t(x.group, locale)).filter(Boolean))];
  const items = c.filter && group ? all.filter((x) => t(x.group, locale) === group) : all;
  const moving = c.layout === "strip" || c.layout === "strips";
  const mosaic = c.layout === "mosaic";
  const round = !mosaic && c.shape === "round";

  const tile = (item: GalleryItem, key: number): ReactNode => {
    const caption = t(item.caption, locale);
    const box = cn("relative block w-full overflow-hidden bg-secondary", mosaic && "h-full");
    // A caption on the photo stays whole however small the frame is set.
    const floor = c.captions === "over" && caption ? 150 : undefined;
    const style = {
      borderRadius: round ? 999 : c.radius,
      aspectRatio: mosaic ? undefined : RATIO[c.shape],
    };
    const photo = (
      <>
        <Photo
          src={item.image!}
          alt={caption}
          position="50% 25%"
          className="absolute inset-0 transition-transform [transition-duration:var(--motion-slow)] group-hover:scale-[1.04]"
        />
        {c.captions === "over" && caption && (
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgb(0_0_0/0.75)] to-transparent p-4 pt-12 text-start font-bold text-[rgb(255_255_255)]">
            {caption}
          </span>
        )}
      </>
    );
    return (
      <figure key={key} className={cn("group", mosaic && "h-full")}>
        {c.zoom ? (
          <Frame
            as="button"
            view={c.imageView}
            sizing={!mosaic}
            floor={floor}
            type="button"
            onClick={() => setOpen(items.indexOf(item))}
            aria-label={`${ar ? "تكبير" : "Enlarge"}: ${caption || (ar ? "صورة" : "Photo")}`}
            className={box}
            style={style}
          >
            {photo}
          </Frame>
        ) : (
          <Frame view={c.imageView} sizing={!mosaic} floor={floor} className={box} style={style}>
            {photo}
          </Frame>
        )}
        {c.captions === "below" && caption && !mosaic && (
          <figcaption className={cn("mt-3", c.shape === "round" && "text-center")}>
            {caption}
          </figcaption>
        )}
      </figure>
    );
  };

  const strip = (list: GalleryItem[], reverse = false) => (
    <Marquee
      seconds={Math.max(24, list.length * 7)}
      reverse={reverse}
      label={t(c.heading, locale) || (ar ? "معرض الصور" : "Photo gallery")}
    >
      {list.map((x, i) => (
        <div key={i} className={c.shape === "landscape" ? "w-72 md:w-80" : "w-44 md:w-56"}>
          {tile(x, i)}
        </div>
      ))}
    </Marquee>
  );

  return (
    <Section id="gallery" config={c}>
      <SectionHead
        config={c}
        action={
          c.filter && groups.length > 1 && !moving ? (
            <div className="flex flex-wrap gap-2">
              {[null, ...groups].map((g) => (
                <button
                  key={g ?? "all"}
                  type="button"
                  aria-pressed={group === g}
                  onClick={() => setGroup(g)}
                  className={cn(
                    "min-h-11 border px-4 transition-colors [transition-duration:var(--motion-fast)]",
                    group === g
                      ? "border-primary bg-primary font-bold text-primary-foreground"
                      : "border-border hover:bg-secondary"
                  )}
                  style={{ borderRadius: c.radius * 0.75 }}
                >
                  {g ?? (ar ? "الكل" : "All")}
                </button>
              ))}
            </div>
          ) : undefined
        }
      />
      {c.layout === "strip" && <Bleed>{strip(items)}</Bleed>}
      {c.layout === "strips" && (
        <Bleed>
          <div className="space-y-4">
            {strip(items)}
            {strip([...items].reverse(), true)}
          </div>
        </Bleed>
      )}
      {c.layout === "slider" && (
        <Slider
          key={group}
          label={t(c.heading, locale)}
          itemWidth={c.shape === "landscape" ? "min(84vw, 560px)" : "min(70vw, 320px)"}
        >
          {items.map(tile)}
        </Slider>
      )}
      {c.layout === "deck" && (
        <Deck
          key={group}
          label={t(c.heading, locale)}
          width={c.shape === "landscape" ? 620 : 380}
          radius={c.radius}
        >
          {items.map(tile)}
        </Deck>
      )}
      {(c.layout === "grid" || mosaic) && (
        <ul
          className={cn(
            "gap-4",
            // Circles gather in the middle; a half-empty row of them looks broken.
            round ? "flex flex-wrap justify-center lg:gap-6" : "grid",
            mosaic
              ? "auto-rows-[44vw] grid-cols-2 md:auto-rows-[240px] md:grid-cols-4"
              : !round && COLUMNS[c.columns]
          )}
          style={
            round
              ? ({
                  "--w": `calc((100% - ${(+c.columns - 1) * 24}px) / ${c.columns})`,
                } as CSSProperties)
              : undefined
          }
        >
          {items.map((x, i) => (
            <li
              key={x.image! + i}
              className={cn(
                "site-rise",
                mosaic && mosaicCell(i, items.length),
                round && "w-[42%] sm:w-[28%] lg:w-[var(--w)]"
              )}
              style={rise(i % 8)}
            >
              {tile(x, i)}
            </li>
          ))}
        </ul>
      )}
      <Actions items={c.actions} radius={c.radius} className="mt-10 justify-center" />

      <Lightbox
        open={open !== null}
        onClose={() => setOpen(null)}
        onMove={
          items.length > 1
            ? (by) => setOpen((i) => ((i ?? 0) + by + items.length) % items.length)
            : undefined
        }
        title={open !== null && items[open] ? t(items[open].caption, locale) : ""}
      >
        {open !== null && items[open] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={items[open].image!}
            alt={t(items[open].caption, locale)}
            className="max-h-[72vh] max-w-full object-contain"
          />
        )}
      </Lightbox>
    </Section>
  );
}

/** Lets a moving strip run to the edges of the screen. */
export function Bleed({ children }: { children: ReactNode }) {
  return <div className="mx-[calc(50%-50vw)]">{children}</div>;
}

const photo = (image: string, ar: string, en: string, gAr: string, gEn: string): GalleryItem => ({
  image,
  caption: { ar, en },
  group: { ar: gAr, en: gEn },
});

export const galleryMedia = defineDesign<Config>({
  id: "media-gallery",
  name: "معرض صور",
  description:
    "صور العيادة أو مرضى وثقوا بنا أو حالات: شبكة، فسيفساء، شريط متحرك، أو سلايدر. مع تصنيف وتكبير وأزرار.",
  Component: Gallery,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    heading: { ar: "داخل العيادة", en: "Inside the clinic" },
    intro: { ar: "", en: "" },
    layout: "mosaic",
    shape: "portrait",
    columns: "4",
    captions: "over",
    filter: true,
    zoom: true,
    actions: [],
    items: [
      photo("/landing/hero-suite.jpg", "مدخل العيادة", "Entrance", "المكان", "The place"),
      photo(
        "/landing/doctor-female.jpg",
        "د. سارة محمود",
        "Dr. Sara Mahmoud",
        "الفريق",
        "The team"
      ),
      photo("/landing/summary-bg.jpg", "منتجات العناية", "Care products", "المكان", "The place"),
      photo("/landing/doctor-male.jpg", "د. كريم عادل", "Dr. Karim Adel", "الفريق", "The team"),
      photo("/website-samples/smile-after.svg", "بعد التبييض", "After whitening", "حالات", "Cases"),
      photo("/landing/hero-suite.jpg", "ممر غرف الكشف", "Rooms corridor", "المكان", "The place"),
    ],
  },
  variants: [
    { id: "mosaic", name: "فسيفساء", config: {} },
    {
      id: "grid",
      name: "شبكة منتظمة",
      config: { layout: "grid", shape: "square", columns: "4" },
    },
    {
      id: "trusted",
      name: "وثقوا بنا (شريط)",
      config: {
        layout: "strip",
        heading: { ar: "وثقوا بنا", en: "They trusted us" },
        intro: {
          ar: "صور منشورة بموافقة أصحابها.",
          en: "Photos shared with their owners' consent.",
        },
        align: "center",
        captions: "below",
        actions: [WHATSAPP_ACTION],
      },
    },
    {
      id: "circles",
      name: "وجوه دائرية",
      config: {
        layout: "grid",
        shape: "round",
        columns: "5",
        captions: "below",
        filter: false,
        align: "center",
      },
    },
    {
      id: "slider",
      name: "سلايدر عريض",
      config: { layout: "slider", shape: "landscape", background: { type: "tone", tone: "muted" } },
    },
    {
      id: "deck",
      name: "كروت متراكبة",
      config: { layout: "deck", shape: "landscape" },
    },
    {
      id: "strips",
      name: "شريطان متعاكسان",
      config: {
        layout: "strips",
        shape: "landscape",
        captions: "none",
        background: { type: "tone", tone: "gradient-deep" },
      },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض الصور",
      description:
        "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة. في «فسيفساء» تحدد الشبكة مقاس كل صورة، فيُطبَّق الباقي فقط.",
      group: "style",
    },
    {
      type: "items",
      key: "items",
      label: "الصور",
      group: "content",
      max: 30,
      itemFields: [
        { key: "image", label: "الصورة", type: "image" },
        { key: "caption", label: "وصف الصورة" },
        { key: "group", label: "التصنيف" },
      ],
    },
    { type: "actions", key: "actions", label: "الأزرار أسفل المعرض", group: "content", max: 3 },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "طريقة العرض",
      group: "layout",
      options: [
        { value: "mosaic", label: "فسيفساء" },
        { value: "grid", label: "شبكة منتظمة" },
        { value: "slider", label: "سلايدر" },
        { value: "deck", label: "كروت متراكبة" },
        { value: "strip", label: "شريط متحرك" },
        { value: "strips", label: "شريطان متعاكسان" },
      ],
    },
    {
      type: "select",
      key: "shape",
      label: "شكل الصورة",
      group: "layout",
      options: [
        { value: "portrait", label: "طولي" },
        { value: "square", label: "مربع" },
        { value: "landscape", label: "عرضي" },
        { value: "round", label: "دائري" },
      ],
      when: { key: "layout", in: ["grid", "slider", "deck", "strip", "strips"] },
    },
    {
      type: "select",
      key: "columns",
      label: "عدد الأعمدة",
      group: "layout",
      options: ["2", "3", "4", "5"].map((value) => ({ value, label: value })),
      when: { key: "layout", in: ["grid"] },
    },
    {
      type: "select",
      key: "captions",
      label: "وصف الصور",
      group: "style",
      options: [
        { value: "over", label: "فوق الصورة" },
        { value: "below", label: "أسفل الصورة" },
        { value: "none", label: "بدون" },
      ],
    },
    {
      type: "boolean",
      key: "filter",
      label: "أزرار التصنيف",
      group: "layout",
      when: { key: "layout", in: ["grid", "mosaic", "slider", "deck"] },
    },
    { type: "boolean", key: "zoom", label: "تكبير الصورة عند الضغط", group: "layout" },
  ]),
});
