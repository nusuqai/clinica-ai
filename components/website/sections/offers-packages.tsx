"use client";

import { Fragment, useState } from "react";
import {
  t,
  type Background,
  type L10n,
  type Locale,
  type PackageUnit,
  type SitePackage,
} from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { Slider } from "../carousel";
import { Deck } from "../deck";
import { defineDesign, type SectionProps } from "../define";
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
  PANEL_DEFAULTS,
  PANEL_FIELDS,
  type PanelConfig,
} from "./shared";

interface Config extends SectionConfig, PanelConfig {
  layout: "grid" | "slider" | "deck" | "ladder" | "tiles" | "picker";
  highlight: number;
  highlightBackground: Background;
  showValidity: boolean;
  /** For packages counted in units: one of them, e.g. "نبضة" / "pulse". */
  unitName: L10n;
  /** Price of one session or unit, and the saving against the smallest package. */
  showUnitPrice: boolean;
}

// ─── Amounts, worded ───────────────────────────────────────────────────────────

/** The word after a number: "١٢ جلسة", "٣ جلسات", "1,500 pulses". */
function unitWord(n: number, unit: PackageUnit, name: L10n, locale: Locale): string {
  if (unit === "unit") {
    const word = t(name, locale);
    return locale === "ar" || n === 1 ? word : `${word}s`;
  }
  if (locale === "en") return n === 1 ? "session" : "sessions";
  return n >= 3 && n <= 10 ? "جلسات" : "جلسة";
}

/** What a package gives, as one figure and its word. */
function amountOf(p: SitePackage, c: Config, locale: Locale): { figure: string; word: string } {
  const units = new Set(p.items.map((i) => i.unit ?? "session"));
  if (units.size === 1) {
    const unit = [...units][0];
    const n = p.items.reduce((sum, i) => sum + i.quantity, 0);
    return { figure: formatNumber(n, locale), word: unitWord(n, unit, c.unitName, locale) };
  }
  // Sessions and units together don't add up: count what is inside instead.
  return {
    figure: formatNumber(p.items.length, locale),
    word: locale === "ar" ? "خدمات" : "services",
  };
}

interface Value {
  /** The price of one session or unit. */
  each: number;
  /** Percent saved against the dearest package of the same thing, when there is one. */
  saving: number | null;
}

/**
 * The price of one session or unit, for packages of a single thing. Only
 * packages of the same thing, counted the same way, are compared: a saving
 * against a different service would not be true.
 */
function valuesOf(packages: SitePackage[]): Map<string, Value> {
  const groups = new Map<string, { id: string; each: number }[]>();
  for (const p of packages) {
    const [item, ...rest] = p.items;
    if (!item || rest.length || item.quantity < 2 || p.price <= 0) continue;
    const key = `${item.unit ?? "session"}|${item.name.ar}`;
    groups.set(key, [...(groups.get(key) ?? []), { id: p.id, each: p.price / item.quantity }]);
  }
  const values = new Map<string, Value>();
  for (const group of groups.values()) {
    const dearest = Math.max(...group.map((g) => g.each));
    for (const g of group) {
      const saving = Math.round((1 - g.each / dearest) * 100);
      values.set(g.id, { each: g.each, saving: group.length > 1 && saving >= 5 ? saving : null });
    }
  }
  return values;
}

/** "١٫٤ ج.م لكل نبضة" / "EGP 1.4 per pulse". */
function eachText(p: SitePackage, value: Value, c: Config, locale: Locale): string {
  const money = formatMoney(Math.round(value.each * 100) / 100, locale);
  const word = unitWord(1, p.items[0].unit ?? "session", c.unitName, locale);
  return locale === "ar" ? `${money} لكل ${word}` : `${money} per ${word}`;
}

function Saving({ percent, className }: { percent: number; className?: string }) {
  const { locale } = useSite();
  return (
    <span
      className={cn(
        "inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-[length:var(--step-sm)] font-bold tabular-nums text-heading",
        className
      )}
    >
      {locale === "ar"
        ? `توفّر ${formatNumber(percent, locale)}٪`
        : `Save ${formatNumber(percent, locale)}%`}
    </span>
  );
}

// ─── The section ───────────────────────────────────────────────────────────────

function PackagesOffers({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const highlight = useBackground(c.highlightBackground);
  const ar = locale === "ar";
  const values = c.showUnitPrice ? valuesOf(data.packages) : new Map<string, Value>();
  const [picked, setPicked] = useState(Math.max(0, c.highlight - 1));
  const count = data.packages.length;

  const validity = (p: SitePackage) =>
    `${ar ? "صالحة لمدة " : "Valid for "}${formatUnit(p.validityDays, "day", locale)}`;
  const quantity = (item: SitePackage["items"][number]) =>
    item.unit === "unit"
      ? `${formatNumber(item.quantity, locale)} ${unitWord(item.quantity, "unit", c.unitName, locale)}`
      : `${formatNumber(item.quantity, locale)}×`;
  const ask = (chosen: boolean, className?: string, size: "md" | "lg" = "lg") => (
    <SiteButton
      href="#book"
      look={chosen ? "solid" : "outline"}
      radius={c.radius * 0.7}
      size={size}
      className={className}
    >
      {ar ? "اطلب الباقة" : "Get this package"}
    </SiteButton>
  );

  /** The first design: what is inside leads, the price closes. */
  const card = (p: SitePackage, i: number) => {
    const chosen = i + 1 === c.highlight;
    const value = values.get(p.id);
    return (
      <div
        {...(chosen ? highlight : {})}
        className={cn(
          "flex h-full flex-col p-7 lg:p-8",
          !chosen && "border border-border bg-surface"
        )}
        style={{ ...(chosen ? highlight.style : {}), borderRadius: c.radius }}
      >
        <h3 className="site-heading text-[length:var(--step-3)] text-heading">
          <bdi>{t(p.name, locale)}</bdi>
        </h3>
        <p className="text-muted-foreground">{t(p.description, locale)}</p>
        <ul className="my-7 space-y-3 border-y border-border py-6">
          {p.items.map((item, n) => (
            <li key={n} className="flex items-baseline gap-4">
              <span className="site-heading min-w-9 shrink-0 text-[length:var(--step-2)] tabular-nums text-brand-ink">
                {quantity(item)}
              </span>
              <bdi>{t(item.name, locale)}</bdi>
            </li>
          ))}
        </ul>
        <div className="mt-auto">
          <p className="site-heading text-[length:var(--step-4)] tabular-nums text-heading">
            {formatMoney(p.price, locale)}
          </p>
          {value && (
            <p className="mt-2 flex flex-wrap items-center gap-2 tabular-nums text-muted-foreground">
              {eachText(p, value, c, locale)}
              {value.saving && <Saving percent={value.saving} />}
            </p>
          )}
          {c.showValidity && <p className="mt-2 text-muted-foreground">{validity(p)}</p>}
          {ask(chosen, "mt-6 w-full")}
        </div>
      </div>
    );
  };

  /** One row of the ladder: the amounts line up and climb. */
  const rung = (p: SitePackage, i: number) => {
    const chosen = i + 1 === c.highlight;
    const value = values.get(p.id);
    const amount = amountOf(p, c, locale);
    return (
      <li
        key={p.id}
        {...(chosen ? highlight : {})}
        style={chosen ? highlight.style : undefined}
        className={cn(
          "grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-4 px-5 py-6 sm:px-7 md:grid-cols-[9rem_1fr_auto_auto] md:gap-x-8 lg:grid-cols-[11rem_1fr_auto_auto]",
          i > 0 && "border-t border-border"
        )}
      >
        <p className="flex flex-col">
          <span className="site-heading text-[length:var(--step-3)] tabular-nums leading-none text-heading">
            {amount.figure}
          </span>
          <span className="mt-1.5 text-muted-foreground">{amount.word}</span>
        </p>
        <div className="min-w-0">
          <h3 className="site-heading text-[length:var(--step-1)] text-heading">
            <bdi>{t(p.name, locale)}</bdi>
          </h3>
          {p.items.length > 1 && (
            <p className="mt-1 text-muted-foreground">
              {p.items.map((item, n) => (
                <Fragment key={n}>
                  {n > 0 && (ar ? "، " : ", ")}
                  <bdi>{t(item.name, locale)}</bdi>{" "}
                  <span className="tabular-nums">{quantity(item)}</span>
                </Fragment>
              ))}
            </p>
          )}
          {c.showValidity && <p className="mt-1 text-muted-foreground">{validity(p)}</p>}
        </div>
        <div className="col-span-2 flex flex-wrap items-center gap-2 tabular-nums text-muted-foreground md:col-span-1 md:flex-col md:items-end md:gap-1.5">
          {value && (
            <>
              <span>{eachText(p, value, c, locale)}</span>
              {value.saving && <Saving percent={value.saving} />}
            </>
          )}
        </div>
        <div className="col-span-2 flex items-center justify-between gap-5 md:col-span-1 md:justify-end">
          <p className="site-heading text-[length:var(--step-2)] tabular-nums text-heading">
            {formatMoney(p.price, locale)}
          </p>
          {ask(chosen, undefined, "md")}
        </div>
      </li>
    );
  };

  /** The amount is the picture. */
  const tile = (p: SitePackage, i: number) => {
    const chosen = i + 1 === c.highlight;
    const value = values.get(p.id);
    const amount = amountOf(p, c, locale);
    return (
      <li key={p.id} className="site-rise" style={rise(i)}>
        <div
          {...(chosen ? highlight : {})}
          className={cn(
            "flex h-full flex-col p-6 lg:p-7",
            !chosen && "border border-border bg-surface"
          )}
          style={{ ...(chosen ? highlight.style : {}), borderRadius: c.radius }}
        >
          <p className="site-heading text-[length:var(--step-5)] tabular-nums leading-none text-brand-ink">
            {amount.figure}
          </p>
          <p className="mt-2 text-[length:var(--step-1)] text-heading">{amount.word}</p>
          {p.items.length > 1 && (
            <ul className="mt-4 space-y-1 text-muted-foreground">
              {p.items.map((item, n) => (
                <li key={n}>
                  <bdi>{t(item.name, locale)}</bdi>{" "}
                  <span className="tabular-nums">{quantity(item)}</span>
                </li>
              ))}
            </ul>
          )}
          <h3 className="site-heading mt-6 text-[length:var(--step-1)] text-heading">
            <bdi>{t(p.name, locale)}</bdi>
          </h3>
          <div className="mt-auto border-t border-border pt-5">
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2">
              <p className="site-heading text-[length:var(--step-3)] tabular-nums text-heading">
                {formatMoney(p.price, locale)}
              </p>
              {value?.saving && <Saving percent={value.saving} />}
            </div>
            {value && (
              <p className="mt-1.5 tabular-nums text-muted-foreground">
                {eachText(p, value, c, locale)}
              </p>
            )}
            {c.showValidity && <p className="mt-1.5 text-muted-foreground">{validity(p)}</p>}
            {ask(chosen, "mt-5 w-full", "md")}
          </div>
        </div>
      </li>
    );
  };

  const at = Math.min(picked, count - 1);
  const shown = data.packages[at];

  return (
    <Section id="packages" config={c}>
      <SectionHead config={c} />
      {c.layout === "ladder" ? (
        <ul
          className="site-rise overflow-hidden border border-border bg-surface"
          style={{ ...rise(1), borderRadius: c.radius * 1.2 }}
        >
          {data.packages.map(rung)}
        </ul>
      ) : c.layout === "tiles" ? (
        <ul
          className={cn(
            "grid gap-5 sm:grid-cols-2",
            count === 3 || count === 5 || count === 6 ? "lg:grid-cols-3" : "lg:grid-cols-4"
          )}
        >
          {data.packages.map(tile)}
        </ul>
      ) : c.layout === "picker" && shown ? (
        <div className="site-rise grid gap-6 lg:grid-cols-[minmax(15rem,1fr)_2fr]" style={rise(1)}>
          {/* Sideways on a phone, a column beside the details on a wide screen. */}
          <ul className="flex snap-x gap-2.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {data.packages.map((p, i) => (
              <li key={p.id} className="shrink-0 snap-start lg:shrink">
                <button
                  type="button"
                  aria-pressed={i === at}
                  onClick={() => setPicked(i)}
                  className={cn(
                    "flex min-h-14 w-full items-center justify-between gap-4 whitespace-nowrap border px-5 text-start transition-colors [transition-duration:var(--motion-fast)] lg:whitespace-normal",
                    i === at
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-heading hover:bg-secondary"
                  )}
                  style={{ borderRadius: c.radius }}
                >
                  <bdi className="site-heading">{t(p.name, locale)}</bdi>
                  <span
                    className={cn(
                      "hidden shrink-0 tabular-nums lg:inline",
                      i === at ? "text-primary-foreground" : "text-muted-foreground"
                    )}
                  >
                    {formatMoney(p.price, locale)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div
            key={shown.id}
            aria-live="polite"
            className="site-fade grid gap-8 border border-border bg-surface p-7 md:grid-cols-[1.3fr_1fr] lg:p-10"
            style={{ borderRadius: c.radius * 1.2 }}
          >
            <div className="min-w-0">
              <h3 className="site-heading text-[length:var(--step-3)] text-heading">
                <bdi>{t(shown.name, locale)}</bdi>
              </h3>
              {t(shown.description, locale) && (
                <p className="mt-2 text-muted-foreground">{t(shown.description, locale)}</p>
              )}
              <ul className="mt-7 space-y-4">
                {shown.items.map((item, n) => (
                  <li key={n} className="flex items-baseline gap-4 border-b border-border pb-4">
                    <span className="site-heading shrink-0 text-[length:var(--step-2)] tabular-nums text-brand-ink">
                      {quantity(item)}
                    </span>
                    <bdi>{t(item.name, locale)}</bdi>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col justify-end md:border-s md:border-border md:ps-8">
              <p className="site-heading text-[length:var(--step-5)] tabular-nums leading-none text-heading">
                {formatMoney(shown.price, locale)}
              </p>
              {values.get(shown.id) && (
                <p className="mt-3 flex flex-wrap items-center gap-2 tabular-nums text-muted-foreground">
                  {eachText(shown, values.get(shown.id)!, c, locale)}
                  {values.get(shown.id)!.saving && (
                    <Saving percent={values.get(shown.id)!.saving!} />
                  )}
                </p>
              )}
              {c.showValidity && <p className="mt-2 text-muted-foreground">{validity(shown)}</p>}
              {ask(true, "mt-7 w-full")}
            </div>
          </div>
        </div>
      ) : c.layout === "deck" ? (
        <Deck
          label={t(c.heading, locale)}
          radius={c.radius}
          panel={
            c.showPanel
              ? {
                  image: c.panelImage,
                  items: data.packages.map((p) => ({
                    title: t(p.name, locale),
                    text: t(p.description, locale),
                  })),
                }
              : undefined
          }
        >
          {data.packages.map((p, i) => (
            <Fragment key={p.id}>{card(p, i)}</Fragment>
          ))}
        </Deck>
      ) : c.layout === "slider" ? (
        <Slider label={t(c.heading, locale)} itemWidth="min(82vw, 380px)">
          {data.packages.map((p, i) => (
            <Fragment key={p.id}>{card(p, i)}</Fragment>
          ))}
        </Slider>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {data.packages.map((p, i) => (
            <li key={p.id} className="site-rise" style={rise(i)}>
              {card(p, i)}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export const packagesOffers = defineDesign<Config>({
  id: "offers-packages",
  name: "الباقات",
  description:
    "كل باقة بما تحتويه من جلسات أو وحدات وسعرها ومدة صلاحيتها، مع سعر الجلسة أو الوحدة وكم توفر، وإبراز واحدة منها.",
  needs: "packages",
  uses: ["packages"],
  Component: PackagesOffers,
  defaults: {
    ...SECTION_DEFAULTS,
    ...PANEL_DEFAULTS,
    layout: "grid",
    heading: { ar: "باقات العلاج", en: "Treatment packages" },
    intro: {
      ar: "جلسات محددة بسعر واحد تعرفه من البداية.",
      en: "A set number of sessions at one price you know from the start.",
    },
    highlight: 2,
    highlightBackground: { type: "tone", tone: "primary" },
    showValidity: true,
    unitName: { ar: "وحدة", en: "unit" },
    showUnitPrice: true,
  },
  variants: [
    { id: "highlight", name: "باقة بارزة", config: {} },
    { id: "equal", name: "باقات متساوية", config: { highlight: 0 } },
    { id: "slider", name: "سلايدر باقات", config: { layout: "slider" } },
    { id: "deck", name: "كروت متراكبة", config: { layout: "deck", highlight: 0 } },
    {
      id: "ladder",
      name: "سلّم الباقات",
      config: { layout: "ladder", highlight: 0, background: { type: "tone", tone: "muted" } },
    },
    { id: "tiles", name: "الكمية أولًا", config: { layout: "tiles" } },
    { id: "picker", name: "اختر الباقة", config: { layout: "picker", highlight: 0 } },
  ],
  fields: sectionFields<Config>([
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "طريقة العرض",
      group: "layout",
      options: [
        { value: "grid", label: "شبكة" },
        { value: "slider", label: "سلايدر" },
        { value: "deck", label: "كروت متراكبة" },
        { value: "ladder", label: "سلّم الباقات" },
        { value: "tiles", label: "الكمية أولًا" },
        { value: "picker", label: "اختر الباقة" },
      ],
    },
    ...PANEL_FIELDS,
    { type: "boolean", key: "showValidity", label: "مدة الصلاحية", group: "content" },
    {
      type: "boolean",
      key: "showUnitPrice",
      label: "سعر الجلسة أو الوحدة وكم توفر",
      description:
        "للباقات التي فيها خدمة واحدة. التوفير مقارنةً بأغلى باقة من نفس الخدمة، ويظهر من ٥٪.",
      group: "content",
    },
    {
      type: "text",
      key: "unitName",
      label: "اسم الوحدة",
      description: "مفرد، للباقات المحسوبة بالوحدة: نبضة، سنتيمتر…",
      group: "content",
    },
    {
      type: "number",
      key: "highlight",
      label: "رقم الباقة البارزة",
      description: "٠ = لا تبرز أي باقة. في «اختر الباقة» هي التي تظهر أولًا.",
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
