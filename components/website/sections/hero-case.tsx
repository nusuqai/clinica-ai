"use client";

import { t } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { Slider } from "../carousel";
import { rise } from "../parts";
import { useSite } from "../site-root";
import {
  COMPARE_MODES,
  Compare,
  PARTS_DEFAULTS,
  Parts,
  StatRow,
  partsFields,
  type CompareMode,
  type PartsConfig,
} from "./kit";
import { Photo, Section } from "./shared";

interface Config extends PartsConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  resultIds: string[];
  compare: CompareMode;
  tall: boolean;
  flip: boolean;
  backdrop: string | null;
  statsStrip: boolean;
}

function CaseHero({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const cases = c.resultIds.length
    ? data.results.filter((r) => c.resultIds.includes(r.id))
    : data.results;
  const parts = c.statsStrip ? { ...c, parts: c.parts.filter((p) => p !== "stats") } : c;
  return (
    <div className="relative isolate">
      <Section config={c}>
        {c.backdrop && (
          <Frame
            view={c.imageView}
            sizing={false}
            aria-hidden
            className="absolute inset-0 -z-10 opacity-15"
          >
            <Photo src={c.backdrop} />
          </Frame>
        )}
        <div
          className={cn(
            "grid items-center gap-12 lg:gap-16",
            cases.length > 0 && (c.tall ? "lg:grid-cols-[1.4fr_1fr]" : "lg:grid-cols-2")
          )}
        >
          <Parts config={parts} data={data} className={cn(c.flip && "lg:order-2")} />
          {cases.length > 0 && (
            <figure
              data-tone="surface"
              className="site-rise p-4 shadow-xl md:p-5"
              style={{ ...rise(2), borderRadius: c.radius * 1.3 }}
            >
              <Slider label={ar ? "حالات قبل وبعد" : "Before and after cases"} itemWidth="100%">
                {cases.map((r) => (
                  <div key={r.id}>
                    <Compare
                      before={r.beforeUrl}
                      after={r.afterUrl}
                      title={t(r.title, locale)}
                      radius={c.radius}
                      mode={c.compare}
                      ratio={c.tall ? "4 / 5" : "4 / 3"}
                    />
                    <p className="site-heading mt-4 text-[length:var(--step-1)] text-heading">
                      {t(r.title, locale)}
                    </p>
                    <p className="text-[length:var(--step-sm)]">{t(r.note, locale)}</p>
                  </div>
                ))}
              </Slider>
              <p className="mt-3 text-[length:var(--step-sm)] text-muted-foreground">
                {ar ? "منشورة بموافقة المريض." : "Shared with the patient's consent."}
              </p>
            </figure>
          )}
        </div>
        {c.statsStrip && c.stats.length > 0 && (
          <div className="site-rise mt-14 border-t border-border pt-8" style={rise(4)}>
            <StatRow items={c.stats} className="justify-between" />
          </div>
        )}
      </Section>
    </div>
  );
}

export const caseHero = defineDesign<Config>({
  id: "hero-case",
  name: "واجهة بحالات قبل وبعد",
  description:
    "الكلام والأزرار، وبجوارهم حالة حقيقية يقارنها الزائر بيده وينتقل بين الحالات. للأسنان والجلدية والتجميل.",
  uses: ["results", "ratings"],
  Component: CaseHero,
  defaults: {
    ...PARTS_DEFAULTS,
    imageView: {},
    heading: { ar: "ابتسامة جديدة،\nبخطة واضحة", en: "A new smile,\nwith a clear plan" },
    text: {
      ar: "قارن بنفسك، ثم احجز كشفًا تعرف فيه ما يناسبك وكم سيكلفك.",
      en: "Compare for yourself, then book a visit to learn what suits you and what it costs.",
    },
    resultIds: [],
    compare: "drag",
    tall: false,
    flip: false,
    backdrop: null,
    statsStrip: false,
  },
  variants: [
    { id: "wide", name: "بطاقة عريضة", config: {} },
    {
      id: "tall",
      name: "صورة طولية وأرقام",
      config: {
        tall: true,
        statsStrip: true,
        backdrop: "/landing/hero-suite.jpg",
        parts: ["badge", "heading", "text", "actions"],
        badge: { ar: "زراعة وتجميل أسنان", en: "Implants and cosmetic dentistry" },
      },
    },
    {
      id: "dark",
      name: "داكنة بصورتين",
      config: {
        compare: "side",
        flip: true,
        background: { type: "tone", tone: "gradient-deep" },
        parts: ["heading", "text", "chips", "actions"],
      },
    },
  ],
  fields: partsFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض صورة الخلفية",
      description: "ملاءمة الصورة ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
      sizing: false,
      image: "backdrop",
    },
    {
      type: "records",
      key: "resultIds",
      from: "results",
      label: "الحالات المعروضة",
      group: "content",
    },
    {
      type: "select",
      key: "compare",
      label: "طريقة المقارنة",
      group: "layout",
      options: COMPARE_MODES,
    },
    { type: "boolean", key: "tall", label: "صورة طولية", group: "layout" },
    { type: "boolean", key: "flip", label: "اعكس مكان الحالة", group: "layout" },
    { type: "boolean", key: "statsStrip", label: "الأرقام في صف أسفل الواجهة", group: "layout" },
    { type: "image", key: "backdrop", label: "صورة خافتة في الخلفية", group: "style" },
  ]),
});
