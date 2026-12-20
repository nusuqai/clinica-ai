"use client";

import { useState } from "react";
import { t } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import { Arrows } from "../motion";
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
  const [at, setAt] = useState(0);
  const current = cases[at % Math.max(1, cases.length)];
  const parts = c.statsStrip ? { ...c, parts: c.parts.filter((p) => p !== "stats") } : c;
  return (
    <div className="relative isolate">
      <Section config={c}>
        {c.backdrop && (
          <div aria-hidden className="absolute inset-0 -z-10 opacity-15">
            <Photo src={c.backdrop} />
          </div>
        )}
        <div
          className={cn(
            "grid items-center gap-12 lg:gap-16",
            current && (c.tall ? "lg:grid-cols-[1.4fr_1fr]" : "lg:grid-cols-2")
          )}
        >
          <Parts config={parts} data={data} className={cn(c.flip && "lg:order-2")} />
          {current && (
            <figure
              data-tone="surface"
              className="site-rise p-4 shadow-xl md:p-5"
              style={{ ...rise(2), borderRadius: c.radius * 1.3 }}
            >
              <div key={current.id} className="site-fade">
                <Compare
                  before={current.beforeUrl}
                  after={current.afterUrl}
                  title={t(current.title, locale)}
                  radius={c.radius}
                  mode={c.compare}
                  ratio={c.tall ? "4 / 5" : "4 / 3"}
                />
              </div>
              <figcaption className="mt-4 flex items-center justify-between gap-4">
                <span aria-live="polite">
                  <span className="site-heading block text-[length:var(--step-1)] text-heading">
                    {t(current.title, locale)}
                  </span>
                  <span className="text-[length:var(--step-sm)]">{t(current.note, locale)}</span>
                </span>
                {cases.length > 1 && (
                  <Arrows onMove={(by) => setAt((at + by + cases.length) % cases.length)} />
                )}
              </figcaption>
              <p className="mt-2 text-[length:var(--step-sm)] text-muted-foreground">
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

export const caseHero = defineComponent<Config>({
  id: "hero-case",
  category: "hero",
  name: "واجهة بحالات قبل وبعد",
  description:
    "الكلام والأزرار، وبجوارهم حالة حقيقية يقارنها الزائر بيده وينتقل بين الحالات. للأسنان والجلدية والتجميل.",
  Component: CaseHero,
  defaults: {
    ...PARTS_DEFAULTS,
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
