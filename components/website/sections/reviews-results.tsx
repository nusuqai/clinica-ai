"use client";

import { useState } from "react";
import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { rise } from "../parts";
import { useSite } from "../site-root";
import { Compare } from "./kit";
import {
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  layout: "one" | "grid";
  note: L10n;
}

function ResultsReviews({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const [picked, setPicked] = useState(0);
  const single = c.layout === "one";
  const shown = single ? data.results.slice(picked, picked + 1) : data.results;

  return (
    <Section id="results" config={c}>
      <div className={cn(single && "grid items-center gap-x-16 gap-y-2 lg:grid-cols-[1fr_1.5fr]")}>
        <div>
          <SectionHead config={c} stacked={single} className={cn(single && "md:mb-8")} />
          {single && data.results.length > 1 && (
            <ul className="site-rise mb-8 border-t border-border" style={rise(1)}>
              {data.results.map((r, i) => (
                <li key={r.id} className="border-b border-border">
                  <button
                    type="button"
                    aria-pressed={i === picked}
                    onClick={() => setPicked(i)}
                    className={cn(
                      "w-full py-4 text-start transition-colors [transition-duration:var(--motion-fast)]",
                      i === picked ? "text-brand-ink" : "text-muted-foreground hover:text-heading"
                    )}
                  >
                    <span className="site-heading block text-[length:var(--step-2)]">
                      {t(r.title, locale)}
                    </span>
                    {t(r.note, locale)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <ul className={cn(!single && "grid gap-x-5 gap-y-10 md:grid-cols-2")}>
          {shown.map((r, i) => (
            <li key={r.id} className="site-rise" style={rise(i + 1)}>
              <Compare
                before={r.beforeUrl}
                after={r.afterUrl}
                title={t(r.title, locale)}
                radius={c.radius}
              />
              {(!single || data.results.length === 1) && (
                <div className="mt-4">
                  <h3 className="site-heading text-[length:var(--step-2)] text-heading">
                    {t(r.title, locale)}
                  </h3>
                  <p className="text-muted-foreground">{t(r.note, locale)}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      {t(c.note, locale) && (
        <p className="mt-8 text-[length:var(--step-sm)] text-muted-foreground">
          {t(c.note, locale)}
        </p>
      )}
    </Section>
  );
}

export const resultsReviews = defineDesign<Config>({
  id: "reviews-results",
  name: "قبل وبعد",
  description:
    "المريض يسحب الخط ليقارن الصورتين. اختره للأسنان والجلدية والتجميل، بصور وافق أصحابها على نشرها.",
  needs: "results",
  uses: ["results"],
  Component: ResultsReviews,
  defaults: {
    ...SECTION_DEFAULTS,
    background: { type: "tone", tone: "surface" },
    heading: { ar: "شاهد الفرق", en: "See the difference" },
    intro: { ar: "اسحب الخط لتقارن.", en: "Drag the line to compare." },
    layout: "one",
    note: {
      ar: "الصور منشورة بموافقة أصحابها، والنتيجة تختلف من شخص لآخر.",
      en: "Photos are shared with consent. Results differ from person to person.",
    },
  },
  variants: [
    { id: "compare-one", name: "مقارنة واحدة كبيرة", config: {} },
    { id: "compare-all", name: "مقارنات متجاورة", config: { layout: "grid" } },
  ],
  fields: sectionFields<Config>([
    { type: "text", key: "note", label: "التنبيه أسفل الصور", group: "content", multiline: true },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "طريقة العرض",
      group: "layout",
      options: [
        { value: "one", label: "حالة واحدة كبيرة" },
        { value: "grid", label: "كل الحالات" },
      ],
    },
  ]),
});
