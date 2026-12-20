"use client";

import { BadgeCheck } from "lucide-react";
import type { ListItem } from "@/lib/website/fields";
import { t, type Background } from "@/lib/website/types";
import { defineComponent, type SectionProps } from "../define";
import { Marquee } from "../motion";
import { useBackground } from "../parts";
import { useSite } from "../site-root";

interface Config {
  items: ListItem[];
  size: "small" | "large";
  seconds: number;
  reverse: boolean;
  background: Background;
}

function TickerTrust({ config: c }: SectionProps<Config>) {
  const { locale } = useSite();
  const band = useBackground(c.background);
  if (!c.items.length) return null;
  const large = c.size === "large";
  return (
    <section {...band} className={large ? "py-8" : "py-4"}>
      <Marquee
        seconds={c.seconds}
        reverse={c.reverse}
        gap={large ? 64 : 44}
        label={locale === "ar" ? "شهادات وعضويات" : "Credentials"}
      >
        {c.items.map((x, i) => (
          <span
            key={i}
            className={
              large
                ? "site-heading text-[length:var(--step-4)] text-heading"
                : "flex items-center gap-2.5 font-bold"
            }
          >
            {!large && <BadgeCheck aria-hidden className="size-5 text-brand-ink" />}
            {t(x.label, locale)}
          </span>
        ))}
      </Marquee>
    </section>
  );
}

export const tickerTrust = defineComponent<Config>({
  id: "trust-ticker",
  category: "trust",
  name: "شريط كلام متحرك",
  description: "سطر واحد يتحرك بالشهادات أو العضويات أو وعود العيادة. ضعه مباشرة بعد الواجهة.",
  Component: TickerTrust,
  defaults: {
    items: [
      { label: { ar: "أعضاء نقابة الأطباء", en: "Medical Syndicate members" } },
      { label: { ar: "تعقيم بأجهزة معتمدة", en: "Certified sterilization" } },
      { label: { ar: "خبرة تتجاوز ١٢ سنة", en: "Over 12 years of experience" } },
      { label: { ar: "تقسيط بدون فوائد", en: "Interest-free installments" } },
    ],
    size: "small",
    seconds: 40,
    reverse: false,
    background: { type: "tone", tone: "primary" },
  },
  variants: [
    { id: "small", name: "شريط رفيع", config: {} },
    {
      id: "large",
      name: "كلام كبير",
      config: { size: "large", seconds: 50, background: { type: "tone", tone: "page" } },
    },
  ],
  fields: [
    {
      type: "items",
      key: "items",
      label: "النصوص",
      group: "content",
      max: 12,
      itemFields: [{ key: "label", label: "النص" }],
    },
    {
      type: "select",
      key: "size",
      label: "الحجم",
      group: "layout",
      options: [
        { value: "small", label: "رفيع" },
        { value: "large", label: "كبير" },
      ],
    },
    {
      type: "number",
      key: "seconds",
      label: "مدة الدورة الواحدة",
      description: "رقم أكبر يعني حركة أبطأ.",
      group: "layout",
      min: 15,
      max: 120,
      step: 5,
      unit: "ث",
    },
    { type: "boolean", key: "reverse", label: "اعكس الاتجاه", group: "layout" },
    { type: "background", key: "background", label: "الخلفية", group: "style" },
  ],
});
