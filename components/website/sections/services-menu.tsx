"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { t } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { rise, tabIds } from "../parts";
import { useSite } from "../site-root";
import {
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  formatUnit,
  priceText,
  sectionFields,
  type SectionConfig,
  RecordName,
} from "./shared";

interface Config extends SectionConfig {
  grouping: "tabs" | "list";
  showPrices: boolean;
  showDuration: boolean;
}

function MenuServices({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const groups = data.specialties
    .map((s) => ({ ...s, services: data.services.filter((x) => x.specialtyId === s.id) }))
    .filter((g) => g.services.length > 0);
  if (!groups.length) return null;

  const list = (services: typeof data.services) => (
    <ul>
      {services.map((s) => (
        <li key={s.id} className="border-b border-border py-5 last:border-0">
          <div className="flex items-baseline gap-3">
            <h4 className="site-heading text-[length:var(--step-1)] text-heading">
              <RecordName record={s} />
            </h4>
            {c.showPrices && (
              <>
                <span
                  aria-hidden
                  className="min-w-4 flex-1 border-b border-dotted border-current opacity-40"
                />
                <span className="shrink-0 text-[length:var(--step-1)] font-bold tabular-nums text-brand-ink">
                  {priceText(s.price, locale)}
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-muted-foreground">
            {t(s.description, locale)}
            {c.showDuration && s.durationMin && (
              <span className={cn(t(s.description, locale) && "before:mx-2 before:content-['|']")}>
                {formatUnit(s.durationMin, "minute", locale)}
              </span>
            )}
          </p>
        </li>
      ))}
    </ul>
  );

  return (
    <Section id="services" config={c}>
      <SectionHead config={c} />
      {c.grouping === "tabs" && groups.length > 1 ? (
        <TabsPrimitive.Root
          defaultValue={groups[0].id}
          dir={locale === "ar" ? "rtl" : "ltr"}
          className="site-rise grid gap-6 lg:grid-cols-[260px_1fr] lg:gap-16"
          style={rise(1)}
        >
          <TabsPrimitive.List
            aria-label={locale === "ar" ? "التخصصات" : "Specialties"}
            className="flex flex-wrap content-start gap-2 lg:flex-col"
          >
            {groups.map((g) => (
              <TabsPrimitive.Trigger
                key={g.id}
                value={g.id}
                {...tabIds("menu", g.id).trigger}
                className="site-heading min-h-12 px-5 text-start text-[length:var(--step-1)] text-heading transition-colors [transition-duration:var(--motion-fast)] hover:bg-secondary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                style={{ borderRadius: c.radius }}
              >
                {t(g.name, locale)}
              </TabsPrimitive.Trigger>
            ))}
          </TabsPrimitive.List>
          {groups.map((g) => (
            <TabsPrimitive.Content
              key={g.id}
              value={g.id}
              {...tabIds("menu", g.id).panel}
              className="lg:min-h-[320px]"
            >
              {list(g.services)}
            </TabsPrimitive.Content>
          ))}
        </TabsPrimitive.Root>
      ) : (
        <div className={cn("gap-x-16", groups.length > 1 && "lg:columns-2")}>
          {groups.map((g, i) => (
            <div key={g.id} className="site-rise mb-10 break-inside-avoid" style={rise(i)}>
              <h3 className="site-heading border-b-2 border-brand-ink pb-3 text-[length:var(--step-2)] text-heading">
                {t(g.name, locale)}
              </h3>
              {list(g.services)}
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

export const menuServices = defineDesign<Config>({
  id: "services-menu",
  name: "قائمة الأسعار",
  description:
    "الخدمات بأسعارها ومدتها مثل قائمة مطبوعة، مقسمة بالتخصص. اختره لعيادة تعلن أسعارها.",
  needs: "services",
  uses: ["services", "specialties"],
  Component: MenuServices,
  defaults: {
    ...SECTION_DEFAULTS,
    background: { type: "tone", tone: "surface" },
    heading: { ar: "الخدمات والأسعار", en: "Services and prices" },
    intro: {
      ar: "السعر المكتوب هو ما تدفعه. ما يحتاج كشفًا أولًا مكتوب بجواره.",
      en: "The price you see is the price you pay. Anything that needs an exam first says so.",
    },
    grouping: "tabs",
    showPrices: true,
    showDuration: true,
  },
  variants: [
    { id: "menu", name: "قائمة أسعار بالتخصص", config: {} },
    { id: "menu-list", name: "قائمة أسعار كاملة", config: { grouping: "list" } },
  ],
  fields: sectionFields<Config>([
    { type: "boolean", key: "showPrices", label: "عرض الأسعار", group: "content" },
    { type: "boolean", key: "showDuration", label: "عرض المدة", group: "content" },
    {
      type: "select",
      key: "grouping",
      shape: true,
      label: "تقسيم التخصصات",
      group: "layout",
      options: [
        { value: "tabs", label: "تخصص واحد في المرة" },
        { value: "list", label: "كل التخصصات معًا" },
      ],
    },
  ]),
});
