"use client";

import { withWhen } from "@/lib/website/fields";
import { t } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { Container, useBackground } from "../parts";
import { useSite } from "../site-root";
import {
  BackdropVideo,
  PARTS_DEFAULTS,
  Parts,
  StatRow,
  partsFields,
  type PartsConfig,
} from "./kit";

interface Config extends PartsConfig {
  video: string | null;
  poster: string | null;
  frame: "full" | "inset" | "panel";
  place: "start" | "center" | "bottom";
  height: number;
  shade: number;
  statsStrip: boolean;
}

function VideoHero({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const band = useBackground(c.background);
  const centered = c.place === "center";
  const panel = c.frame === "panel";
  // The numbers move to the strip, so they are not said twice.
  const parts = c.statsStrip ? { ...c, parts: c.parts.filter((p) => p !== "stats") } : c;
  return (
    <section
      data-tone="page"
      className={cn(c.frame === "inset" && "p-3 md:p-5")}
      aria-label={t(c.heading, locale)}
    >
      <div
        {...band}
        className={cn(
          "relative isolate flex overflow-hidden",
          c.place === "bottom" ? "items-end" : "items-center"
        )}
        style={{
          ...band.style,
          minHeight: `min(${c.height}px, 92svh)`,
          borderRadius: c.frame === "inset" ? c.radius * 1.4 : 0,
        }}
      >
        <BackdropVideo src={c.video} poster={c.poster} />
        {!panel && (
          // The shade is the section's own background, so the text colour chosen
          // for that background stays readable over any footage.
          <div
            aria-hidden
            {...band}
            className="absolute inset-0"
            style={{ ...band.style, opacity: c.shade / 100 }}
          />
        )}
        <Container maxWidth={c.maxWidth} className="relative">
          <div
            data-tone={panel ? "surface" : undefined}
            className={cn(panel && "my-8 max-w-xl p-7 shadow-xl md:p-10")}
            style={panel ? { borderRadius: c.radius } : { paddingBlock: c.paddingY }}
          >
            <Parts config={parts} data={data} centered={centered && !panel} />
          </div>
        </Container>
      </div>
      {c.statsStrip && c.stats.length > 0 && (
        <Container maxWidth={c.maxWidth} className="relative z-10 -mt-12">
          <div
            data-tone="surface"
            className="px-6 py-6 shadow-lg md:px-10"
            style={{ borderRadius: c.radius }}
          >
            <StatRow items={c.stats} className="justify-between" />
          </div>
        </Container>
      )}
    </section>
  );
}

export const videoHero = defineDesign<Config>({
  id: "hero-video",
  name: "فيديو في الخلفية",
  description:
    "فيديو صامت للعيادة خلف الكلام. غيّر الإطار ومكان الكلام ودرجة التعتيم لتحصل على شكل مختلف. بدون حركة تظهر الصورة الثابتة.",
  uses: ["ratings"],
  Component: VideoHero,
  defaults: {
    ...PARTS_DEFAULTS,
    heading: { ar: "تعال وشاهد\nقبل أن تقرر", en: "Come and see\nbefore you decide" },
    text: {
      ar: "جولة في العيادة: الاستقبال وغرف الكشف والأجهزة، كما ستجدها يوم زيارتك.",
      en: "A look around the clinic: reception, rooms and equipment, just as you will find them.",
    },
    background: { type: "tone", tone: "primary" },
    video: "/website-samples/lobby.mp4",
    poster: "/landing/hero-suite.jpg",
    frame: "full",
    place: "start",
    height: 760,
    shade: 72,
    statsStrip: false,
  },
  variants: [
    { id: "full", name: "ملء الشاشة", config: {} },
    {
      id: "center",
      name: "الكلام في المنتصف",
      config: {
        place: "center",
        frame: "inset",
        headingSize: "huge",
        parts: ["heading", "text", "actions"],
      },
    },
    {
      id: "panel",
      name: "بطاقة فوق الفيديو",
      config: {
        frame: "panel",
        headingSize: "medium",
        parts: ["heading", "text", "actions", "rating"],
      },
    },
    {
      id: "strip",
      name: "مع شريط أرقام",
      config: { place: "bottom", statsStrip: true, parts: ["heading", "actions"] },
    },
  ],
  fields: withWhen(
    partsFields<Config>([
      { type: "video", key: "video", label: "الفيديو", group: "content" },
      {
        type: "image",
        key: "poster",
        label: "الصورة الثابتة",
        description: "تظهر حتى يحمّل الفيديو، ولمن أوقف الحركة على جهازه.",
        group: "content",
      },
      { type: "boolean", key: "statsStrip", label: "شريط أرقام أسفل الفيديو", group: "layout" },
      {
        type: "select",
        key: "frame",
        label: "الإطار",
        group: "layout",
        options: [
          { value: "full", label: "بعرض الشاشة" },
          { value: "inset", label: "بهامش وحواف مستديرة" },
          { value: "panel", label: "الكلام داخل بطاقة" },
        ],
      },
      {
        type: "select",
        key: "place",
        label: "مكان الكلام",
        group: "layout",
        options: [
          { value: "start", label: "بداية السطر" },
          { value: "center", label: "المنتصف" },
          { value: "bottom", label: "الأسفل" },
        ],
      },
      {
        type: "number",
        key: "height",
        label: "ارتفاع الواجهة",
        group: "layout",
        min: 420,
        max: 1000,
        step: 20,
        unit: "px",
      },
      {
        type: "number",
        key: "shade",
        label: "تغطية الفيديو بلون الخلفية",
        description: "أقل من ٦٠٪ قد يجعل الكلام صعب القراءة.",
        group: "style",
        min: 30,
        max: 95,
        step: 5,
        unit: "%",
        when: { key: "frame", in: ["full", "inset"] },
      },
    ]),
    // Inside a card, the card decides the space around the words.
    { paddingY: { key: "frame", in: ["full", "inset"] } }
  ),
});
