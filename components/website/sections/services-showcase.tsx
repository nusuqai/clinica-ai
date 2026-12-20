"use client";

import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ChevronDown, Plus } from "lucide-react";
import { useState } from "react";
import { whatsappLink, bookLink } from "@/lib/website/links";
import { t, type L10n, type SiteService } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { Slider } from "../carousel";
import { Deck } from "../deck";
import { SiteButton, rise } from "../parts";
import { useSite, A } from "../site-root";
import { Forward, Picture, serviceImage } from "./kit";
import {
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  formatNumber,
  priceText,
  sectionFields,
  specialtyOf,
  type SectionConfig,
  PANEL_DEFAULTS,
  PANEL_FIELDS,
  type PanelConfig,
  RecordName,
} from "./shared";

interface Config extends SectionConfig, PanelConfig {
  serviceIds: string[];
  layout: "cards" | "slider" | "deck" | "photos" | "rows" | "list";
  tabs: boolean;
  initial: number;
  showPrice: boolean;
  readMore: boolean;
  buttonLabel: L10n;
  buttonTo: "book" | "whatsapp";
}

function ShowcaseServices({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const [tab, setTab] = useState<string | null>(null);
  const [all, setAll] = useState(false);

  const services = c.serviceIds.length
    ? c.serviceIds.flatMap((id) => data.services.find((s) => s.id === id) ?? [])
    : data.services;
  if (!services.length) return null;
  const groups = data.specialties.filter((x) => services.some((s) => s.specialtyId === x.id));
  const inTab = tab ? services.filter((s) => s.specialtyId === tab) : services;
  const cut = !["slider", "deck"].includes(c.layout) && !all && inTab.length > c.initial;
  const shown = cut ? inTab.slice(0, c.initial) : inTab;

  const book = (s: SiteService) =>
    c.buttonTo === "book"
      ? bookLink({ service: s.id })
      : whatsappLink(
          ar
            ? `مرحبًا، أريد حجز «${t(s.name, locale)}».`
            : `Hello, I would like to book "${t(s.name, locale)}".`
        );
  const icon = (s: SiteService) => specialtyOf(data, s.specialtyId)?.icon ?? "";
  const price = (s: SiteService) =>
    c.showPrice && <p className="font-bold text-brand-ink">{priceText(s.price, locale)}</p>;
  const button = (s: SiteService) =>
    t(c.buttonLabel, locale) && (
      <SiteButton href={book(s)} look="soft" radius={c.radius * 0.7}>
        {t(c.buttonLabel, locale)}
      </SiteButton>
    );

  const card = (s: SiteService) => (
    <article
      className="flex h-full flex-col overflow-hidden border border-border bg-surface"
      style={{ borderRadius: c.radius }}
    >
      <div className="aspect-[4/3] overflow-hidden">
        <Picture src={serviceImage(data, s)} icon={icon(s)} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="site-heading text-[length:var(--step-2)] text-heading">
          <RecordName record={s} />
        </h3>
        <p>{t(s.description, locale)}</p>
        {c.readMore && !(c.layout === "deck" && c.showPanel) && <Details service={s} />}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          {price(s)}
          {button(s)}
        </div>
      </div>
    </article>
  );

  const photo = (s: SiteService) => (
    <A
      href={s.href ?? book(s)}
      className="group relative block aspect-[3/4] overflow-hidden"
      style={{ borderRadius: c.radius }}
    >
      <Picture
        src={serviceImage(data, s)}
        icon={icon(s)}
        className="absolute inset-0 transition-transform [transition-duration:var(--motion-slow)] group-hover:scale-105"
      />
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-[rgb(0_0_0/0.82)] to-transparent p-5 pt-20 text-[rgb(255_255_255)]">
        <span>
          <span className="site-heading block text-[length:var(--step-1)]">
            <bdi>{t(s.name, locale)}</bdi>
          </span>
          {c.showPrice && (
            <span className="block text-[length:var(--step-sm)]">{priceText(s.price, locale)}</span>
          )}
        </span>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Forward />
        </span>
      </span>
    </A>
  );

  return (
    <Section id="services" config={c}>
      <SectionHead config={c} />
      {c.tabs && groups.length > 1 && (
        <div className="site-slider site-rise -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {[null, ...groups].map((g) => {
            const on = tab === (g?.id ?? null);
            const count = g
              ? services.filter((s) => s.specialtyId === g.id).length
              : services.length;
            return (
              <button
                key={g?.id ?? "all"}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setTab(g?.id ?? null);
                  setAll(false);
                }}
                className={cn(
                  "flex min-h-11 shrink-0 items-center gap-2 border px-4 transition-colors [transition-duration:var(--motion-fast)]",
                  on
                    ? "border-primary bg-primary font-bold text-primary-foreground"
                    : "border-border hover:bg-secondary"
                )}
                style={{ borderRadius: c.radius * 0.75 }}
              >
                {g ? t(g.name, locale) : ar ? "الكل" : "All"}
                <span className="text-[length:var(--step-sm)] opacity-75">
                  {formatNumber(count, locale)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {c.layout === "deck" ? (
        <Deck
          key={tab}
          label={t(c.heading, locale)}
          radius={c.radius}
          panel={
            c.showPanel
              ? {
                  image: c.panelImage,
                  items: shown.map((s) => ({
                    title: t(s.name, locale),
                    text: t(s.details ?? s.description, locale),
                  })),
                }
              : undefined
          }
        >
          {shown.map((s) => (
            <div key={s.id} className="h-full">
              {card(s)}
            </div>
          ))}
        </Deck>
      ) : c.layout === "slider" ? (
        <Slider key={tab} label={t(c.heading, locale)} itemWidth="min(76vw, 320px)">
          {shown.map((s) => (
            <div key={s.id} className="h-full">
              {card(s)}
            </div>
          ))}
        </Slider>
      ) : c.layout === "list" ? (
        <AccordionPrimitive.Root type="single" collapsible className="border-t border-border">
          {shown.map((s) => (
            <AccordionPrimitive.Item key={s.id} value={s.id} className="border-b border-border">
              <AccordionPrimitive.Header asChild>
                <h3>
                  <AccordionPrimitive.Trigger className="site-heading group flex w-full items-center gap-5 py-5 text-start text-[length:var(--step-2)] text-heading hover:text-brand-ink">
                    <span className="flex-1">
                      <bdi>{t(s.name, locale)}</bdi>
                    </span>
                    {c.showPrice && (
                      <span className="hidden text-[length:var(--step-1)] text-brand-ink sm:block">
                        {priceText(s.price, locale)}
                      </span>
                    )}
                    <Plus className="size-5 shrink-0 transition-transform [transition-duration:var(--motion-fast)] group-data-[state=open]:rotate-45" />
                  </AccordionPrimitive.Trigger>
                </h3>
              </AccordionPrimitive.Header>
              <AccordionPrimitive.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                <div className="grid gap-6 pb-7 sm:grid-cols-[220px_1fr]">
                  <div
                    className="aspect-[4/3] overflow-hidden"
                    style={{ borderRadius: c.radius * 0.8 }}
                  >
                    <Picture src={serviceImage(data, s)} icon={icon(s)} />
                  </div>
                  <div className="space-y-4">
                    <p className="max-w-xl">{t(s.details ?? s.description, locale)}</p>
                    <div className="sm:hidden">{price(s)}</div>
                    {button(s)}
                  </div>
                </div>
              </AccordionPrimitive.Content>
            </AccordionPrimitive.Item>
          ))}
        </AccordionPrimitive.Root>
      ) : c.layout === "rows" ? (
        <ul className="space-y-14 lg:space-y-20">
          {shown.map((s, i) => (
            <li
              key={s.id}
              className="site-rise grid items-center gap-7 lg:grid-cols-2 lg:gap-16"
              style={rise(i)}
            >
              <div
                className={cn("aspect-[16/11] overflow-hidden", i % 2 === 1 && "lg:order-2")}
                style={{ borderRadius: c.radius }}
              >
                <Picture src={serviceImage(data, s)} icon={icon(s)} />
              </div>
              <div className="space-y-3">
                <h3 className="site-heading text-[length:var(--step-4)] text-heading">
                  <RecordName record={s} />
                </h3>
                <p className="max-w-lg text-[length:var(--step-1)]">
                  {t(s.details ?? s.description, locale)}
                </p>
                {price(s)}
                <div className="pt-2">{button(s)}</div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul
          className={cn(
            "grid gap-5",
            c.layout === "photos"
              ? "grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
              : "sm:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {shown.map((s, i) => (
            <li key={s.id} className="site-rise" style={rise(i % 6)}>
              {c.layout === "photos" ? photo(s) : card(s)}
            </li>
          ))}
        </ul>
      )}

      {cut && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setAll(true)}
            className="inline-flex min-h-12 items-center gap-2 border border-border px-6 font-bold text-heading transition-colors hover:bg-secondary"
            style={{ borderRadius: c.radius * 0.75 }}
          >
            {ar
              ? `اعرض كل الخدمات (${formatNumber(inTab.length, locale)})`
              : `Show all ${inTab.length} services`}
            <ChevronDown aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </Section>
  );
}

/** The longer text, opened on demand. */
function Details({ service: s }: { service: SiteService }) {
  const { locale } = useSite();
  const [open, setOpen] = useState(false);
  if (!s.details) return null;
  const ar = locale === "ar";
  return (
    <>
      {open && <p className="site-fade">{t(s.details, locale)}</p>}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="min-h-9 w-fit font-bold text-brand-ink hover:underline hover:underline-offset-4"
      >
        {open ? (ar ? "اقرأ أقل" : "Read less") : ar ? "اقرأ المزيد" : "Read more"}
      </button>
    </>
  );
}

export const showcaseServices = defineDesign<Config>({
  id: "services-showcase",
  name: "عرض الخدمات",
  description:
    "كل الخدمات أو خدمات تختارها: بطاقات، سلايدر، صور، صفوف كبيرة أو قائمة تُفتح. مع أقسام و«اقرأ المزيد» و«اعرض الكل».",
  needs: "services",
  uses: ["services", "specialties"],
  Component: ShowcaseServices,
  defaults: {
    ...SECTION_DEFAULTS,
    ...PANEL_DEFAULTS,
    heading: { ar: "خدماتنا", en: "Our services" },
    background: { type: "tone", tone: "muted" },
    serviceIds: [],
    layout: "cards",
    tabs: true,
    initial: 6,
    showPrice: true,
    readMore: true,
    buttonLabel: { ar: "احجز", en: "Book" },
    buttonTo: "book",
  },
  variants: [
    { id: "cards", name: "بطاقات واقرأ المزيد", config: {} },
    {
      id: "slider",
      name: "سلايدر",
      config: { layout: "slider", background: { type: "tone", tone: "page" } },
    },
    {
      id: "deck",
      name: "كروت متراكبة",
      config: { layout: "deck", background: { type: "tone", tone: "page" } },
    },
    {
      id: "photos",
      name: "صور كبيرة",
      config: {
        layout: "photos",
        initial: 4,
        buttonTo: "whatsapp",
        background: { type: "tone", tone: "surface" },
      },
    },
    {
      id: "rows",
      name: "خدمات مختارة في صفوف",
      config: {
        layout: "rows",
        tabs: false,
        serviceIds: ["implant", "laser"],
        heading: { ar: "الأكثر طلبًا", en: "Most requested" },
        background: { type: "tone", tone: "page" },
      },
    },
    {
      id: "list",
      name: "قائمة تُفتح",
      config: { layout: "list", background: { type: "tone", tone: "surface" } },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "records",
      key: "serviceIds",
      from: "services",
      label: "الخدمات المعروضة",
      group: "content",
    },
    {
      type: "text",
      key: "buttonLabel",
      label: "نص زر الخدمة",
      description: "اتركه فارغًا لإخفائه.",
      group: "content",
    },
    {
      type: "select",
      key: "buttonTo",
      label: "الزر يفتح",
      group: "content",
      options: [
        { value: "book", label: "الحجز" },
        { value: "whatsapp", label: "واتساب باسم الخدمة" },
      ],
    },
    { type: "boolean", key: "showPrice", label: "السعر", group: "content" },
    ...PANEL_FIELDS,
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "طريقة العرض",
      group: "layout",
      options: [
        { value: "cards", label: "بطاقات" },
        { value: "slider", label: "سلايدر" },
        { value: "deck", label: "كروت متراكبة" },
        { value: "photos", label: "صور كبيرة" },
        { value: "rows", label: "صف لكل خدمة" },
        { value: "list", label: "قائمة تُفتح" },
      ],
    },
    { type: "boolean", key: "tabs", label: "أزرار التخصصات", group: "layout" },
    {
      type: "boolean",
      key: "readMore",
      label: "زر «اقرأ المزيد»",
      group: "layout",
      when: { key: "layout", in: ["cards", "slider", "deck"] },
    },
    {
      type: "number",
      key: "initial",
      label: "العدد قبل «اعرض الكل»",
      group: "layout",
      min: 2,
      max: 24,
      when: { key: "layout", in: ["cards", "photos", "rows", "list"] },
    },
  ]),
});
