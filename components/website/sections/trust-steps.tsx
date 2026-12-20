"use client";

import type { CSSProperties } from "react";
import type { ListItem } from "@/lib/website/fields";
import { t } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import { rise } from "../parts";
import { useSite } from "../site-root";
import {
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  formatNumber,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  items: ListItem[];
  direction: "row" | "column";
}

function StepsTrust({ config: c }: SectionProps<Config>) {
  const { locale } = useSite();
  if (!c.items.length) return null;
  const row = c.direction === "row";
  return (
    <Section config={c}>
      <div className={cn(!row && "grid gap-x-16 lg:grid-cols-[1fr_1.4fr]")}>
        <SectionHead config={c} className={cn(!row && "md:flex-col md:items-start")} />
        <ol
          className={cn("grid", row && "lg:grid-cols-[repeat(var(--steps),minmax(0,1fr))]")}
          style={{ "--steps": c.items.length } as CSSProperties}
        >
          {c.items.map((item, i) => (
            <li
              key={i}
              className={cn(
                "site-rise group relative grid grid-cols-[auto_1fr] gap-x-5 pb-10 last:pb-0",
                row && "lg:block lg:pb-0 lg:pe-8"
              )}
              style={rise(i)}
            >
              {/* The line that joins this step to the next. */}
              <span
                aria-hidden
                className={cn(
                  "absolute bottom-0 start-6 top-12 w-px bg-border group-last:hidden",
                  row && "lg:bottom-auto lg:end-0 lg:start-12 lg:top-6 lg:h-px lg:w-auto"
                )}
              />
              <span
                className="site-heading relative flex size-12 items-center justify-center bg-primary text-[length:var(--step-1)] text-primary-foreground"
                style={{ borderRadius: c.radius }}
              >
                {formatNumber(i + 1, locale)}
              </span>
              <div className={cn("pt-1.5", row && "lg:pt-6")}>
                <h3 className="site-heading text-[length:var(--step-2)] text-heading">
                  {t(item.title, locale)}
                </h3>
                <p className="mt-1.5 text-muted-foreground">{t(item.text, locale)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

export const stepsTrust = defineComponent<Config>({
  id: "trust-steps",
  category: "about",
  name: "خطوات الزيارة",
  description:
    "ماذا يحدث من الحجز حتى المتابعة، خطوة بخطوة. يطمئن المريض الجديد ويقلل الأسئلة على واتساب.",
  Component: StepsTrust,
  defaults: {
    ...SECTION_DEFAULTS,
    background: { type: "tone", tone: "muted" },
    heading: { ar: "زيارتك الأولى", en: "Your first visit" },
    radius: 24,
    direction: "row",
    items: [
      {
        title: { ar: "تحجز", en: "You book" },
        text: {
          ar: "من الموقع أو واتساب، ويصلك تأكيد بالموعد والعنوان.",
          en: "On the site or WhatsApp. You get the time and address by message.",
        },
      },
      {
        title: { ar: "يفحصك الطبيب", en: "You are examined" },
        text: {
          ar: "يسمع شكواك أولًا، ولا يطلب أشعة أو تحاليل إلا إن لزمت.",
          en: "The doctor listens, examines you, and asks for scans only if needed.",
        },
      },
      {
        title: { ar: "تعرف الخطة والسعر", en: "You see the plan and price" },
        text: {
          ar: "خطة مكتوبة تأخذها معك، وتقرر وقتما تشاء.",
          en: "A written plan to take home. Decide whenever you like.",
        },
      },
      {
        title: { ar: "نتابعك", en: "We follow up" },
        text: {
          ar: "نسأل عنك بعد العلاج ونذكرك بموعدك القادم.",
          en: "We check on you after treatment and remind you of the next visit.",
        },
      },
    ],
  },
  fields: sectionFields<Config>([
    {
      type: "items",
      key: "items",
      label: "الخطوات",
      group: "content",
      max: 5,
      itemFields: [
        { key: "title", label: "عنوان الخطوة" },
        { key: "text", label: "شرحها", multiline: true },
      ],
    },
    {
      type: "select",
      key: "direction",
      label: "اتجاه الخطوات",
      description: "على الهاتف دائمًا تحت بعضها.",
      group: "layout",
      options: [
        { value: "row", label: "بجوار بعضها" },
        { value: "column", label: "تحت بعضها" },
      ],
    },
  ]),
});
