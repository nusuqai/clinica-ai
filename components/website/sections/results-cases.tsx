"use client";

import { MessageCircle } from "lucide-react";
import { useState } from "react";
import { whatsappLink } from "@/lib/website/links";
import { t, type L10n, type SiteResult } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import { Arrows, Slider } from "../motion";
import { SiteButton, rise } from "../parts";
import { useSite } from "../site-root";
import { COMPARE_MODES, Compare, type CompareMode } from "./kit";
import {
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  priceText,
  sectionFields,
  specialtyOf,
  type SectionConfig,
  formatNumber,
} from "./shared";

interface Config extends SectionConfig {
  resultIds: string[];
  layout: "slider" | "focus" | "grid" | "story";
  compare: CompareMode;
  filter: boolean;
  showPrice: boolean;
  wantLabel: L10n;
  askLabel: L10n;
  note: L10n;
}

function CasesResults({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const [at, setAt] = useState(0);
  const [specialty, setSpecialty] = useState<string | null>(null);

  const serviceOf = (r: SiteResult) => data.services.find((s) => s.id === r.serviceId);
  const all = c.resultIds.length
    ? data.results.filter((r) => c.resultIds.includes(r.id))
    : data.results;
  const groups = [
    ...new Set(all.map((r) => serviceOf(r)?.specialtyId).filter((x): x is string => !!x)),
  ];
  const cases = specialty ? all.filter((r) => serviceOf(r)?.specialtyId === specialty) : all;
  if (!all.length) return null;

  /** The message names the case, so the clinic knows what the patient saw. */
  const asks = (r: SiteResult, size: "md" | "lg" = "md") => {
    const title = t(r.title, locale);
    const want = t(c.wantLabel, locale);
    const ask = t(c.askLabel, locale);
    if (!want && !ask) return null;
    return (
      <div className="mt-5 flex flex-wrap gap-2">
        {want && (
          <SiteButton
            size={size}
            radius={c.radius * 0.75}
            href={whatsappLink(
              ar
                ? `مرحبًا، شاهدت حالة «${title}» في موقعكم وأريد نتيجة مثلها. ما الخطوة الأولى؟`
                : `Hello, I saw the case "${title}" on your website and would like a result like it. What is the first step?`
            )}
          >
            <MessageCircle aria-hidden className="size-5" />
            {want}
          </SiteButton>
        )}
        {ask && (
          <SiteButton
            size={size}
            look="outline"
            radius={c.radius * 0.75}
            href={whatsappLink(
              ar
                ? `مرحبًا، عندي سؤال عن حالة «${title}» في موقعكم: `
                : `Hello, I have a question about the case "${title}" on your website: `
            )}
          >
            {ask}
          </SiteButton>
        )}
      </div>
    );
  };

  const details = (r: SiteResult, large = false) => {
    const service = serviceOf(r);
    return (
      <div>
        <h3
          className={cn(
            "site-heading text-heading",
            large ? "text-[length:var(--step-4)]" : "text-[length:var(--step-2)]"
          )}
        >
          {t(r.title, locale)}
        </h3>
        <p className={cn("mt-1", large && "text-[length:var(--step-1)]")}>{t(r.note, locale)}</p>
        {c.showPrice && service && (
          <p className="mt-2 font-bold text-brand-ink">{priceText(service.price, locale)}</p>
        )}
        {asks(r, large ? "lg" : "md")}
      </div>
    );
  };

  const compare = (r: SiteResult, ratio?: string) => (
    <Compare
      before={r.beforeUrl}
      after={r.afterUrl}
      title={t(r.title, locale)}
      radius={c.radius}
      mode={c.compare}
      ratio={ratio}
    />
  );

  const current = cases[at % cases.length];
  const filters = c.filter && groups.length > 1 && (
    <div className="flex flex-wrap gap-2">
      {[null, ...groups].map((g) => (
        <button
          key={g ?? "all"}
          type="button"
          aria-pressed={specialty === g}
          onClick={() => {
            setSpecialty(g);
            setAt(0);
          }}
          className={cn(
            "min-h-11 border px-4 transition-colors [transition-duration:var(--motion-fast)]",
            specialty === g
              ? "border-primary bg-primary font-bold text-primary-foreground"
              : "border-border hover:bg-secondary"
          )}
          style={{ borderRadius: c.radius * 0.75 }}
        >
          {g ? t(specialtyOf(data, g)!.name, locale) : ar ? "كل الحالات" : "All cases"}
        </button>
      ))}
    </div>
  );

  return (
    <Section id="results" config={c}>
      <SectionHead config={c} action={filters || undefined} />

      {c.layout === "focus" && (
        <div className="site-rise grid items-center gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
          <div key={current.id} className="site-fade">
            {compare(current)}
          </div>
          <div aria-live="polite">
            {details(current, true)}
            {cases.length > 1 && (
              <div className="mt-8 flex items-center gap-4 border-t border-border pt-5">
                <Arrows onMove={(by) => setAt((at + by + cases.length) % cases.length)} />
                <span className="tabular-nums text-muted-foreground" dir="ltr">
                  {formatNumber((at % cases.length) + 1, locale)} /{" "}
                  {formatNumber(cases.length, locale)}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {c.layout === "slider" && (
        <Slider key={specialty} label={t(c.heading, locale)} itemWidth="min(84vw, 480px)" gap={24}>
          {cases.map((r) => (
            <article
              key={r.id}
              className="h-full border border-border bg-surface p-4 md:p-5"
              style={{ borderRadius: c.radius * 1.4 }}
            >
              {compare(r)}
              <div className="px-1 pb-1 pt-5">{details(r)}</div>
            </article>
          ))}
        </Slider>
      )}

      {c.layout === "grid" && (
        <ul className="grid gap-x-6 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
          {cases.map((r, i) => (
            <li key={r.id} className="site-rise" style={rise(i)}>
              {compare(r, "1 / 1")}
              <div className="pt-5">{details(r)}</div>
            </li>
          ))}
        </ul>
      )}

      {c.layout === "story" && (
        <ul className="space-y-16 lg:space-y-24">
          {cases.map((r, i) => (
            <li
              key={r.id}
              className="site-rise grid items-center gap-8 lg:grid-cols-2 lg:gap-16"
              style={rise(i)}
            >
              <div className={cn(i % 2 === 1 && "lg:order-2")}>{compare(r)}</div>
              {details(r, true)}
            </li>
          ))}
        </ul>
      )}

      {t(c.note, locale) && (
        <p className="mt-10 text-[length:var(--step-sm)] text-muted-foreground">
          {t(c.note, locale)}
        </p>
      )}
    </Section>
  );
}

export const casesResults = defineComponent<Config>({
  id: "results-cases",
  category: "results",
  name: "حالات مع أزرار واتساب",
  description:
    "حالات قبل وبعد، وتحت كل حالة زر «أريد نتيجة مثلها» وزر للسؤال عنها. رسالة واتساب تذكر اسم الحالة تلقائيًا.",
  needs: "results",
  Component: CasesResults,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "نتائج حقيقية", en: "Real results" },
    intro: {
      ar: "قارن، ولو أعجبتك النتيجة اسألنا عنها مباشرة.",
      en: "Compare, and ask us about any result you like.",
    },
    resultIds: [],
    layout: "slider",
    compare: "drag",
    filter: true,
    showPrice: false,
    wantLabel: { ar: "أريد نتيجة مثلها", en: "I want this result" },
    askLabel: { ar: "اسأل عن الحالة", en: "Ask about it" },
    note: {
      ar: "الصور منشورة بموافقة أصحابها، والنتيجة تختلف من شخص لآخر.",
      en: "Photos are shared with consent. Results differ from person to person.",
    },
  },
  variants: [
    { id: "slider", name: "سلايدر بطاقات", config: {} },
    {
      id: "focus",
      name: "حالة واحدة كبيرة",
      config: {
        layout: "focus",
        background: { type: "tone", tone: "gradient-deep" },
        filter: false,
      },
    },
    { id: "grid", name: "شبكة بزر تبديل", config: { layout: "grid", compare: "tap" } },
    {
      id: "story",
      name: "صور متجاورة بالتبادل",
      config: {
        layout: "story",
        compare: "side",
        showPrice: true,
        background: { type: "tone", tone: "surface" },
      },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "records",
      key: "resultIds",
      from: "results",
      label: "الحالات المعروضة",
      group: "content",
    },
    {
      type: "text",
      key: "wantLabel",
      label: "زر طلب نفس النتيجة",
      description: "اتركه فارغًا لإخفائه.",
      group: "content",
    },
    {
      type: "text",
      key: "askLabel",
      label: "زر السؤال عن الحالة",
      description: "اتركه فارغًا لإخفائه.",
      group: "content",
    },
    { type: "text", key: "note", label: "التنبيه أسفل الصور", group: "content", multiline: true },
    { type: "boolean", key: "showPrice", label: "سعر الخدمة مع الحالة", group: "content" },
    {
      type: "select",
      key: "layout",
      label: "طريقة العرض",
      group: "layout",
      options: [
        { value: "slider", label: "سلايدر بطاقات" },
        { value: "focus", label: "حالة واحدة كبيرة" },
        { value: "grid", label: "شبكة" },
        { value: "story", label: "صف لكل حالة" },
      ],
    },
    {
      type: "select",
      key: "compare",
      label: "طريقة المقارنة",
      group: "layout",
      options: COMPARE_MODES,
    },
    { type: "boolean", key: "filter", label: "أزرار التخصصات", group: "layout" },
  ]),
});
