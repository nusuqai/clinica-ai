"use client";

import { t, type Background } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import { SiteButton, rise, useBackground } from "../parts";
import { useSite } from "../site-root";
import {
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  formatMoney,
  formatNumber,
  formatUnit,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  highlight: number;
  highlightBackground: Background;
  showValidity: boolean;
}

function PackagesOffers({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const highlight = useBackground(c.highlightBackground);
  const ar = locale === "ar";
  return (
    <Section id="packages" config={c}>
      <SectionHead config={c} />
      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {data.packages.map((p, i) => {
          const chosen = i + 1 === c.highlight;
          return (
            <li key={p.id} className="site-rise" style={rise(i)}>
              <div
                {...(chosen ? highlight : {})}
                className={cn(
                  "flex h-full flex-col p-7 lg:p-8",
                  !chosen && "border border-border bg-surface"
                )}
                style={{ ...(chosen ? highlight.style : {}), borderRadius: c.radius }}
              >
                <h3 className="site-heading text-[length:var(--step-3)] text-heading">
                  {t(p.name, locale)}
                </h3>
                <p className="text-muted-foreground">{t(p.description, locale)}</p>
                {/* What is inside leads; the price closes. */}
                <ul className="my-7 space-y-3 border-y border-border py-6">
                  {p.items.map((item, n) => (
                    <li key={n} className="flex items-baseline gap-4">
                      <span className="site-heading w-9 shrink-0 text-[length:var(--step-2)] tabular-nums text-brand-ink">
                        {formatNumber(item.quantity, locale)}×
                      </span>
                      {t(item.name, locale)}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto">
                  <p className="site-heading text-[length:var(--step-4)] tabular-nums text-heading">
                    {formatMoney(p.price, locale)}
                  </p>
                  {c.showValidity && (
                    <p className="mt-2 text-muted-foreground">
                      {ar ? "صالحة لمدة " : "Valid for "}
                      {formatUnit(p.validityDays, "day", locale)}
                    </p>
                  )}
                  <SiteButton
                    href="#book"
                    look={chosen ? "solid" : "outline"}
                    radius={c.radius * 0.7}
                    size="lg"
                    className="mt-6 w-full"
                  >
                    {ar ? "اطلب الباقة" : "Get this package"}
                  </SiteButton>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export const packagesOffers = defineComponent<Config>({
  id: "offers-packages",
  category: "offers",
  name: "الباقات",
  description: "كل باقة بما تحتويه من جلسات وسعرها ومدة صلاحيتها، مع إبراز واحدة منها.",
  needs: "packages",
  Component: PackagesOffers,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "باقات العلاج", en: "Treatment packages" },
    intro: {
      ar: "جلسات محددة بسعر واحد تعرفه من البداية.",
      en: "A set number of sessions at one price you know from the start.",
    },
    highlight: 2,
    highlightBackground: { type: "tone", tone: "primary" },
    showValidity: true,
  },
  fields: sectionFields<Config>([
    { type: "boolean", key: "showValidity", label: "مدة الصلاحية", group: "content" },
    {
      type: "number",
      key: "highlight",
      label: "رقم الباقة البارزة",
      description: "٠ = لا تبرز أي باقة.",
      group: "layout",
      min: 0,
      max: 12,
    },
    {
      type: "background",
      key: "highlightBackground",
      label: "خلفية الباقة البارزة",
      group: "style",
    },
  ]),
});
