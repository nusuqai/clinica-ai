"use client";

import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { Plus } from "lucide-react";
import { useState } from "react";
import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { SiteButton, rise, waHref } from "../parts";
import { useCurrentRecord, useSite } from "../site-root";
import {
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  source: "general" | "service" | "topics";
  serviceId: string | null;
  layout: "side" | "stacked";
  askLabel: L10n;
}

function FaqHelp({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const [picked, setPicked] = useState<string | null>(null);
  const topics = [
    { id: null as string | null, name: { ar: "أسئلة عامة", en: "General" } },
    ...data.services
      .filter((s) => data.faqs.some((f) => f.serviceId === s.id))
      .map((s) => ({ id: s.id as string | null, name: s.name })),
  ].filter((topic) => data.faqs.some((f) => f.serviceId === topic.id));
  const byTopic = c.source === "topics" && topics.length > 1;
  const record = useCurrentRecord();
  const topic = byTopic
    ? (topics.find((x) => x.id === picked) ?? topics[0]).id
    : c.source === "service"
      ? c.serviceId
      : record?.kind === "service"
        ? record.service.id
        : null;
  const items = data.faqs.filter((f) => f.serviceId === topic);
  if (!items.length) return null;
  const ask = t(c.askLabel, locale);
  const side = c.layout === "side";
  return (
    <Section id="faq" config={c}>
      <div className={cn(side && "grid gap-x-20 lg:grid-cols-[1fr_1.6fr]")}>
        <SectionHead
          config={c}
          stacked={side}
          className={cn(side && "lg:gap-7")}
          action={
            ask && data.whatsapp ? (
              <SiteButton href={waHref(data.whatsapp)} look="outline" radius={c.radius}>
                {ask}
              </SiteButton>
            ) : undefined
          }
        />
        <div>
          {byTopic && (
            <div
              className="site-rise mb-6 flex flex-wrap gap-2"
              role="group"
              aria-label={ar ? "موضوع الأسئلة" : "Question topics"}
            >
              {topics.map((x) => (
                <button
                  key={x.id ?? "general"}
                  type="button"
                  aria-pressed={x.id === topic}
                  onClick={() => setPicked(x.id)}
                  className={cn(
                    "min-h-11 border px-4 transition-colors [transition-duration:var(--motion-fast)]",
                    x.id === topic
                      ? "border-primary bg-primary font-bold text-primary-foreground"
                      : "border-border hover:bg-secondary"
                  )}
                  style={{ borderRadius: c.radius * 0.75 }}
                >
                  {t(x.name, locale)}
                </button>
              ))}
            </div>
          )}
          <AccordionPrimitive.Root
            key={topic}
            type="single"
            collapsible
            defaultValue="0"
            dir={locale === "ar" ? "rtl" : "ltr"}
            className="site-rise border-t border-border"
            style={rise(1)}
          >
            {items.map((item, i) => (
              <AccordionPrimitive.Item key={i} value={String(i)} className="border-b border-border">
                <AccordionPrimitive.Header asChild>
                  <h3>
                    <AccordionPrimitive.Trigger className="site-heading group flex w-full items-center justify-between gap-6 py-5 text-start text-[length:var(--step-1)] text-heading transition-colors [transition-duration:var(--motion-fast)] hover:text-brand-ink lg:py-6 lg:text-[length:var(--step-2)]">
                      {t(item.question, locale)}
                      <Plus className="size-5 shrink-0 text-brand-ink transition-transform [transition-duration:var(--motion-fast)] group-data-[state=open]:rotate-45" />
                    </AccordionPrimitive.Trigger>
                  </h3>
                </AccordionPrimitive.Header>
                {/* Always in the page, so search engines read every answer. */}
                <AccordionPrimitive.Content
                  forceMount
                  className="overflow-hidden data-[state=closed]:hidden data-[state=open]:animate-accordion-down"
                >
                  <p className="max-w-2xl whitespace-pre-line pb-6 text-[length:var(--step-1)]">
                    {t(item.answer, locale)}
                  </p>
                </AccordionPrimitive.Content>
              </AccordionPrimitive.Item>
            ))}
          </AccordionPrimitive.Root>
        </div>
      </div>
    </Section>
  );
}

export const faqHelp = defineDesign<Config>({
  id: "help-faq",
  name: "الأسئلة الشائعة",
  description: "أسئلة تُفتح واحدًا بعد الآخر، وزر واتساب لمن لم يجد سؤاله.",
  uses: ["faqs", "services", "contact"],
  Component: FaqHelp,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "قبل أن تحجز", en: "Before you book" },
    layout: "side",
    source: "general",
    serviceId: null,
    askLabel: { ar: "اسأل على واتساب", en: "Ask on WhatsApp" },
  },
  variants: [
    { id: "side", name: "العنوان بجوار الأسئلة", config: {} },
    {
      id: "stacked",
      name: "العنوان فوق الأسئلة",
      config: { layout: "stacked", maxWidth: 860 },
    },
    {
      id: "topics",
      name: "مقسمة حسب الخدمة",
      config: { source: "topics", background: { type: "tone", tone: "muted" } },
    },
    {
      id: "service",
      name: "أسئلة خدمة واحدة",
      config: {
        source: "service",
        serviceId: "implant",
        layout: "stacked",
        maxWidth: 860,
        heading: { ar: "أسئلة عن زراعة الأسنان", en: "Implant questions" },
      },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "select",
      key: "source",
      label: "أي أسئلة تظهر",
      group: "content",
      options: [
        { value: "general", label: "أسئلة العيادة العامة" },
        { value: "service", label: "أسئلة خدمة واحدة" },
        { value: "topics", label: "الكل، مقسمة حسب الخدمة" },
      ],
    },
    {
      type: "record",
      key: "serviceId",
      from: "services",
      label: "الخدمة",
      group: "content",
      when: { key: "source", in: ["service"] },
    },
    {
      type: "text",
      key: "askLabel",
      label: "زر واتساب",
      description: "اتركه فارغًا لإخفائه.",
      group: "content",
    },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "مكان العنوان",
      group: "layout",
      options: [
        { value: "side", label: "بجوار الأسئلة" },
        { value: "stacked", label: "فوق الأسئلة" },
      ],
    },
  ]),
});
