"use client";

import type { CSSProperties } from "react";
import type { ListItem } from "@/lib/website/fields";
import { t, type L10n } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { rise, useBackground } from "../parts";
import { useSite, useSiteData, A } from "../site-root";
import { resolveHref } from "@/lib/website/links";
import {
  BackdropVideo,
  Forward,
  PARTS_DEFAULTS,
  Parts,
  partsFields,
  type PartsConfig,
} from "./kit";
import { Photo, Section } from "./shared";

type Composition = "arch" | "offset" | "edge" | "card" | "portrait";

interface Config extends PartsConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  composition: Composition;
  image: string | null;
  imagePosition: "top" | "center" | "bottom";
  secondImage: string | null;
  video: string | null;
  flip: boolean;
  notes: ListItem[];
  sealLabel: L10n;
  sealHref: string;
}

const POSITION = { top: "50% 12%", center: "50% 50%", bottom: "50% 90%" };

function StageHero({ config: c, data }: SectionProps<Config>) {
  const pos = POSITION[c.imagePosition];
  const notes = c.notes.slice(0, 2);

  if (c.composition === "edge") return <EdgeHero config={c} data={data} />;
  if (c.composition === "portrait") return <PortraitHero config={c} data={data} />;

  const hasMedia = c.image || c.video;
  return (
    <Section config={c}>
      <div
        className={cn(
          "grid items-center gap-12 lg:gap-16",
          hasMedia && (c.composition === "offset" ? "lg:grid-cols-[1fr_1.1fr]" : "lg:grid-cols-2")
        )}
      >
        <Parts config={c} data={data} className={cn(c.flip && "lg:order-2")} />

        {hasMedia && c.composition === "arch" && (
          <div className="site-rise relative mx-auto w-full max-w-[460px] pb-6" style={rise(2)}>
            <div
              aria-hidden
              className="absolute -inset-x-6 bottom-0 top-10 border border-border"
              style={{ borderRadius: `999px 999px ${c.radius}px ${c.radius}px` }}
            />
            <Frame
              view={c.imageView}
              className="relative aspect-[4/5] overflow-hidden bg-secondary"
              style={{ borderRadius: `999px 999px ${c.radius}px ${c.radius}px` }}
            >
              <Media config={c} position={pos} />
            </Frame>
            {c.secondImage && (
              <div className="absolute end-0 top-2 size-24 overflow-hidden rounded-full border-4 border-background shadow-lg md:-end-4 md:size-28">
                <Photo src={c.secondImage} position="50% 20%" />
              </div>
            )}
            {notes.map((n, i) => (
              <Note
                key={i}
                item={n}
                radius={c.radius}
                className={i ? "-end-2 bottom-28 md:-end-10" : "-start-2 top-1/4 md:-start-12"}
              />
            ))}
            <Seal config={c} className="-bottom-2 -start-2 md:-start-8" />
          </div>
        )}

        {hasMedia && c.composition === "offset" && (
          <div className="site-rise relative pb-20 md:pb-28" style={rise(2)}>
            <Frame
              view={c.imageView}
              className="relative ms-auto aspect-[5/6] w-[82%] overflow-hidden bg-secondary"
              style={{ borderRadius: c.radius, borderStartEndRadius: 0 }}
            >
              <Media config={c} position={pos} />
            </Frame>
            {c.secondImage && (
              <div
                className="absolute bottom-0 start-0 aspect-[4/3] w-[54%] overflow-hidden border-[6px] border-background bg-secondary"
                style={{ borderRadius: c.radius, borderStartEndRadius: "45%" }}
              >
                <Photo src={c.secondImage} position="50% 20%" />
              </div>
            )}
            <Seal config={c} large className="bottom-8 end-[16%] md:bottom-12" />
            {notes[0] && <Note item={notes[0]} radius={c.radius} className="end-0 top-6" />}
          </div>
        )}

        {hasMedia && c.composition === "card" && (
          <Frame
            view={c.imageView}
            floor={notes[0] ? 200 : undefined}
            className="site-rise relative aspect-[4/5] max-h-[640px] w-full overflow-hidden bg-secondary shadow-xl"
            style={{ ...rise(2), borderRadius: c.radius * 1.6 }}
          >
            <Media config={c} position={pos} />
            {notes[0] && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgb(0_0_0/0.75)] to-transparent p-6 pt-20 text-[rgb(255_255_255)]">
                <NoteText item={notes[0]} inherit />
              </div>
            )}
          </Frame>
        )}
      </div>
    </Section>
  );
}

function Media({ config: c, position }: { config: Config; position: string }) {
  if (c.video) return <BackdropVideo src={c.video} poster={c.image} />;
  return c.image ? <Photo src={c.image} position={position} /> : null;
}

/** Words on one calm half, one photo to the very edge of the screen on the other. */
function EdgeHero({ config: c, data }: SectionProps<Config>) {
  const band = useBackground(c.background);
  return (
    <Section config={{ ...c, maxWidth: 3000, paddingY: 0 }} className="-mx-5 md:-mx-8">
      <div className={cn("grid lg:min-h-[min(820px,92vh)]", c.image && "lg:grid-cols-2")}>
        <div
          data-tone={band["data-tone"]}
          className={cn(
            "flex items-center px-5 md:px-8 lg:pe-16 lg:ps-[max(2rem,calc((100vw-var(--w))/2))]",
            c.flip && "lg:order-2 lg:pe-[max(2rem,calc((100vw-var(--w))/2))] lg:ps-16"
          )}
          style={
            { "--w": `${c.maxWidth}px`, paddingBlock: c.paddingY, ...band.style } as CSSProperties
          }
        >
          <Parts config={c} data={data} />
        </div>
        {(c.image || c.video) && (
          <div className="relative min-h-[60vw] overflow-hidden lg:min-h-0">
            <Frame view={c.imageView} fill className="absolute inset-0">
              <Media config={c} position={POSITION[c.imagePosition]} />
            </Frame>
            {c.notes[0] && (
              <Note item={c.notes[0]} radius={c.radius} className="bottom-6 start-6" />
            )}
          </div>
        )}
      </div>
    </Section>
  );
}

/** The doctor standing large over a darkened photo, with a name card. */
function PortraitHero({ config: c, data }: SectionProps<Config>) {
  return (
    <div className="relative isolate overflow-hidden">
      <Section config={{ ...c, paddingY: 0 }}>
        {(c.secondImage || c.video) && (
          <div className="absolute inset-0 -z-10 opacity-25 mix-blend-luminosity">
            <BackdropVideo src={c.video} poster={c.secondImage} />
          </div>
        )}
        <div className={cn("grid items-end gap-10", c.image && "lg:grid-cols-[1.15fr_1fr]")}>
          <Parts
            config={c}
            data={data}
            className={cn("self-center", c.flip && "lg:order-2")}
            // The photo stands on the bottom edge, so only the words get the spacing.
          />
          {c.image && (
            <div
              className="site-rise relative mx-auto w-full max-w-[480px] self-end"
              style={rise(2)}
            >
              <div
                aria-hidden
                className="absolute inset-x-[6%] bottom-0 top-[8%] rounded-t-full bg-primary opacity-40"
              />
              <Frame
                view={c.imageView}
                className="relative aspect-[5/6] overflow-hidden"
                style={{ borderRadius: "999px 999px 0 0" }}
              >
                <Photo src={c.image} position={POSITION[c.imagePosition]} />
              </Frame>
              {c.notes[0] && (
                <Note
                  item={c.notes[0]}
                  radius={c.radius}
                  className="bottom-8 start-0 md:-start-10"
                />
              )}
            </div>
          )}
        </div>
      </Section>
    </div>
  );
}

function NoteText({ item, inherit = false }: { item: ListItem; inherit?: boolean }) {
  const { locale } = useSite();
  return (
    <>
      <span className={cn("block font-bold leading-snug", !inherit && "text-heading")}>
        {t(item.title, locale)}
      </span>
      <span className="block text-[length:var(--step-sm)] leading-snug">
        {t(item.text, locale)}
      </span>
    </>
  );
}

/** A small card resting on a photo. */
function Note({ item, radius, className }: { item: ListItem; radius: number; className?: string }) {
  return (
    <div
      data-tone="surface"
      className={cn("absolute max-w-[240px] px-4 py-3 shadow-lg", className)}
      style={{ borderRadius: radius * 0.8 }}
    >
      <NoteText item={item} />
    </div>
  );
}

/** The round button that sits where two photos meet. */
function Seal({
  config: c,
  large = false,
  className,
}: {
  config: Config;
  large?: boolean;
  className?: string;
}) {
  const { locale } = useSite();
  const href = resolveHref(c.sealHref, useSiteData());
  const label = t(c.sealLabel, locale);
  if (!label || !href) return null;
  return (
    <A
      href={href}
      className={cn(
        "absolute flex flex-col items-center justify-center gap-1 rounded-full bg-primary p-3 text-center font-bold leading-tight text-primary-foreground shadow-lg transition-transform [transition-duration:var(--motion-fast)] hover:scale-105",
        large ? "size-32 text-[length:var(--step-1)] md:size-40" : "size-24 md:size-28",
        className
      )}
    >
      {label}
      <Forward className="size-5" />
    </A>
  );
}

export const stageHero = defineDesign<Config>({
  id: "hero-stage",
  name: "واجهة مركّبة",
  description:
    "خمسة تكوينات للصورة بجوار الكلام: قوس، صورتان متداخلتان، نصف شاشة، بطاقة، وصورة الطبيب كبيرة. العناصر تُرتّب وتُخفى بحرية.",
  uses: ["ratings"],
  Component: StageHero,
  defaults: {
    ...PARTS_DEFAULTS,
    imageView: {},
    composition: "arch",
    image: "/landing/doctor-female.jpg",
    imagePosition: "top",
    secondImage: "/landing/summary-bg.jpg",
    video: null,
    flip: false,
    heading: { ar: "جمالك كما هو،\nبعناية أدق", en: "Still you,\ncared for precisely" },
    text: {
      ar: "جلدية وليزر وتجميل على يد أطباء متخصصين، بخطة تشرح لك كل خطوة قبل أن تبدأ.",
      en: "Dermatology, laser and aesthetics by specialists, with every step explained before you start.",
    },
    notes: [
      {
        title: { ar: "٨ تخصصات", en: "8 specialties" },
        text: { ar: "تحت سقف واحد", en: "under one roof" },
      },
      {
        title: { ar: "٣ فروع", en: "3 branches" },
        text: { ar: "في القاهرة والجيزة", en: "in Cairo and Giza" },
      },
    ],
    sealLabel: { ar: "احجز الآن", en: "Book now" },
    sealHref: "#book",
  },
  variants: [
    { id: "arch", name: "قوس وبطاقات", config: {} },
    {
      id: "offset",
      name: "صورتان متداخلتان",
      config: {
        composition: "offset",
        image: "/landing/hero-suite.jpg",
        imagePosition: "center",
        secondImage: "/landing/doctor-female.jpg",
        video: "/website-samples/lobby.mp4",
        parts: ["heading", "text", "rating", "actions"],
        headingSize: "huge",
        notes: [],
        sealLabel: { ar: "اكتشف الخدمات", en: "Discover treatments" },
        sealHref: "#services",
        actions: [],
      },
    },
    {
      id: "edge",
      name: "نصف شاشة",
      config: {
        composition: "edge",
        image: "/landing/summary-bg.jpg",
        imagePosition: "center",
        parts: ["badge", "heading", "text", "actions"],
        badge: { ar: "جلدية وليزر", en: "Dermatology and laser" },
        headingSize: "huge",
        notes: [],
        background: { type: "tone", tone: "surface" },
      },
    },
    {
      id: "card",
      name: "بطاقة طويلة",
      config: {
        composition: "card",
        image: "/landing/doctor-male.jpg",
        parts: ["heading", "text", "actions", "chips"],
        heading: { ar: "رعاية تكبر\nمع طفلك", en: "Care that grows\nwith your child" },
        text: {
          ar: "من أول تطعيم حتى سن المدرسة، ملف واحد وطبيب يعرفه.",
          en: "From the first vaccine to school age: one file and a doctor who knows them.",
        },
      },
    },
    {
      id: "portrait",
      name: "الطبيب كبيرًا",
      config: {
        composition: "portrait",
        image: "/landing/doctor-male.jpg",
        secondImage: "/landing/hero-suite.jpg",
        background: { type: "tone", tone: "gradient-deep" },
        parts: ["badge", "heading", "text", "actions"],
        badge: { ar: "د. كريم عادل", en: "Dr. Karim Adel" },
        heading: { ar: "نتيجة طبيعية\nبيد استشاري", en: "A natural result\nfrom a consultant" },
        notes: [
          {
            title: { ar: "د. كريم عادل", en: "Dr. Karim Adel" },
            text: { ar: "استشاري زراعة الأسنان", en: "Consultant implantologist" },
          },
        ],
      },
    },
  ],
  fields: partsFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض الصورة",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
      image: "image",
    },
    {
      type: "select",
      key: "composition",
      shape: true,
      label: "التكوين",
      group: "layout",
      options: [
        { value: "arch", label: "قوس وبطاقات" },
        { value: "offset", label: "صورتان متداخلتان" },
        { value: "edge", label: "صورة حتى حافة الشاشة" },
        { value: "card", label: "بطاقة طويلة" },
        { value: "portrait", label: "الطبيب كبيرًا" },
      ],
    },
    { type: "boolean", key: "flip", label: "اعكس مكان الصورة", group: "layout" },
    { type: "image", key: "image", label: "الصورة الرئيسية", group: "content" },
    {
      type: "select",
      key: "imagePosition",
      label: "الجزء الظاهر من الصورة",
      group: "layout",
      options: [
        { value: "top", label: "الأعلى" },
        { value: "center", label: "المنتصف" },
        { value: "bottom", label: "الأسفل" },
      ],
    },
    {
      type: "image",
      key: "secondImage",
      label: "الصورة الثانية",
      group: "content",
      when: { key: "composition", in: ["arch", "offset", "portrait"] },
    },
    {
      type: "video",
      key: "video",
      label: "فيديو بدل الصورة الرئيسية",
      description: "يعمل صامتًا وبلا توقف. الصورة تظهر حتى يحمّل.",
      group: "content",
    },
    {
      type: "items",
      key: "notes",
      label: "بطاقات فوق الصورة",
      group: "content",
      max: 2,
      itemFields: [
        { key: "title", label: "العنوان" },
        { key: "text", label: "النص" },
      ],
    },
    {
      type: "text",
      key: "sealLabel",
      label: "الزر الدائري",
      description: "اتركه فارغًا لإخفائه.",
      group: "content",
      when: { key: "composition", in: ["arch", "offset"] },
    },
    {
      type: "link",
      key: "sealHref",
      label: "وجهة الزر الدائري",
      group: "content",
      when: { key: "composition", in: ["arch", "offset"] },
    },
  ]),
});
