"use client";

import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import { SiteButton, rise, waHref } from "../parts";
import { useSite } from "../site-root";
import {
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  look: "grid" | "line";
  askLabel: L10n;
}

function InsuranceTrust({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ask = t(c.askLabel, locale);
  return (
    <Section id="insurance" config={c}>
      <SectionHead
        config={c}
        action={
          ask && data.whatsapp ? (
            <SiteButton href={waHref(data.whatsapp)} look="outline" radius={c.radius}>
              {ask}
            </SiteButton>
          ) : undefined
        }
      />
      <ul
        className={cn(
          "site-rise",
          c.look === "grid"
            ? // Cells share their borders, like a printed table.
              "grid grid-cols-2 overflow-hidden border border-border md:grid-cols-3 [&>li]:-mb-px [&>li]:-me-px [&>li]:border-b [&>li]:border-e [&>li]:border-border"
            : "flex flex-wrap gap-x-10 gap-y-3"
        )}
        style={{ ...rise(1), borderRadius: c.look === "grid" ? c.radius : undefined }}
      >
        {data.insurers.map((x) => (
          <li
            key={x.id}
            className={cn(
              "site-heading text-heading",
              c.look === "grid"
                ? "flex min-h-24 items-center justify-center px-4 text-center text-[length:var(--step-1)] lg:min-h-32 lg:text-[length:var(--step-2)]"
                : "text-[length:var(--step-3)]"
            )}
          >
            {t(x.name, locale)}
          </li>
        ))}
      </ul>
    </Section>
  );
}

export const insuranceTrust = defineComponent<Config>({
  id: "trust-insurance",
  category: "trust",
  name: "شركات التأمين",
  description:
    "جهات التأمين المتعاقد معها، وزر للسؤال عن جهة غير موجودة. من أكثر ما يسأل عنه المرضى قبل الحجز.",
  needs: "insurers",
  Component: InsuranceTrust,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "نتعامل مع تأمينك", en: "We work with your insurance" },
    look: "grid",
    askLabel: { ar: "شركتك غير موجودة؟ اسألنا", en: "Not listed? Ask us" },
    paddingY: 80,
  },
  fields: sectionFields<Config>([
    {
      type: "text",
      key: "askLabel",
      label: "زر السؤال على واتساب",
      description: "اتركه فارغًا لإخفائه.",
      group: "content",
    },
    {
      type: "select",
      key: "look",
      label: "طريقة العرض",
      group: "layout",
      options: [
        { value: "grid", label: "جدول" },
        { value: "line", label: "أسماء متتابعة" },
      ],
    },
  ]),
});
