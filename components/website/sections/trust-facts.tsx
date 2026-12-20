"use client";

import type { ListItem } from "@/lib/website/fields";
import { t, type L10n } from "@/lib/website/types";
import { defineDesign, type SectionProps } from "../define";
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
  fromData: boolean;
  extra: ListItem[];
}

function FactsTrust({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const years = data.doctors.reduce((sum, d) => sum + (d.yearsOfExperience ?? 0), 0);
  // Arabic counts 3 to 10 with a plural and larger numbers with a singular.
  const counted: { n: number; few: L10n; many: string }[] = [
    {
      n: years,
      few: { ar: "سنوات خبرة مجتمعة لأطبائنا", en: "years of experience combined" },
      many: "سنة خبرة مجتمعة لأطبائنا",
    },
    { n: data.doctors.length, few: { ar: "أطباء", en: "doctors" }, many: "طبيبًا" },
    { n: data.specialties.length, few: { ar: "تخصصات", en: "specialties" }, many: "تخصصًا" },
    { n: data.branches.length, few: { ar: "فروع", en: "branches" }, many: "فرعًا" },
  ];
  const facts = [
    // "1 branch" is not worth a headline, so only real counts above one appear.
    ...(c.fromData
      ? counted
          .filter((f) => f.n > 1)
          .map((f) => ({
            value: formatNumber(f.n, locale),
            label: locale === "ar" && f.n > 10 ? f.many : t(f.few, locale),
          }))
      : []),
    ...c.extra.map((x) => ({ value: t(x.value, locale), label: t(x.label, locale) })),
  ];
  if (!facts.length) return null;

  return (
    <Section config={c}>
      <SectionHead config={c} />
      <dl className="flex flex-wrap gap-x-10 gap-y-8 lg:flex-nowrap lg:items-end lg:justify-between">
        {facts.map((f, i) => (
          <div
            key={i}
            className="site-rise flex min-w-[120px] max-w-[240px] flex-col-reverse"
            style={rise(i)}
          >
            <dt>{f.label}</dt>
            {/* The first number leads; the others support it. */}
            <dd
              className={`site-heading tabular-nums text-heading ${i === 0 ? "text-[length:calc(var(--step-6)*1.5)] leading-none" : "text-[length:var(--step-5)] leading-tight"}`}
            >
              {f.value}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

export const factsTrust = defineDesign<Config>({
  id: "trust-facts",
  name: "العيادة بالأرقام",
  description:
    "أرقام كبيرة تُحسب من بيانات العيادة نفسها، فلا يظهر رقم غير حقيقي. يمكن إضافة أرقام مكتوبة.",
  uses: ["doctors", "specialties", "branches"],
  Component: FactsTrust,
  defaults: {
    ...SECTION_DEFAULTS,
    background: { type: "tone", tone: "accent" },
    paddingY: 72,
    fromData: true,
    extra: [],
  },
  fields: sectionFields<Config>([
    {
      type: "boolean",
      key: "fromData",
      label: "أرقام من بيانات العيادة",
      description: "الخبرة والأطباء والتخصصات والفروع.",
      group: "content",
    },
    {
      type: "items",
      key: "extra",
      label: "أرقام إضافية",
      description: "اكتب فقط ما يمكن للعيادة إثباته.",
      group: "content",
      max: 4,
      itemFields: [
        { key: "value", label: "الرقم" },
        { key: "label", label: "معناه" },
      ],
    },
  ]),
});
