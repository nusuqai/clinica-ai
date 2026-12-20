"use client";

import { Fragment } from "react";
import type { CSSProperties } from "react";
import { t, type SiteOffer, type Background } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { Slider } from "../carousel";
import { Deck } from "../deck";
import { defineDesign, type SectionProps } from "../define";
import { rise, useBackground } from "../parts";
import { useSite, A } from "../site-root";
import {
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  formatEnds,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  ticketBackground: Background;
  columns: "two" | "one" | "slider" | "deck";
  showEnds: boolean;
}

const STUB = "clamp(112px, 30%, 190px)";

/** Two bites out of the ticket's edge, exactly where the stub tears off. */
function ticketMask(rtl: boolean): CSSProperties {
  const x = rtl ? `calc(100% - ${STUB})` : STUB;
  const bite = (y: string) => `radial-gradient(circle 11px at ${x} ${y}, transparent 97%, black)`;
  const mask = `${bite("0")} top / 100% 51% no-repeat, ${bite("100%")} bottom / 100% 51% no-repeat`;
  return { mask, WebkitMask: mask };
}

function TicketsOffers({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ticket = useBackground(c.ticketBackground);
  const offers = data.offers.filter((o) => !o.endsAt || new Date(o.endsAt).getTime() > Date.now());
  if (!offers.length) return null;

  const card = (o: SiteOffer) => (
    <A
      href="#book"
      {...ticket}
      className="group grid h-full min-h-[148px]"
      style={{
        ...ticket.style,
        ...ticketMask(locale === "ar"),
        gridTemplateColumns: `${STUB} 1fr`,
        borderRadius: c.radius,
      }}
    >
      <span className="site-heading flex items-center justify-center border-e-2 border-dashed border-text/40 px-2 text-center text-[length:var(--step-4)] leading-tight text-heading">
        {t(o.badge, locale)}
      </span>
      <span className="flex flex-col justify-center gap-1 p-5 lg:p-7">
        <span className="site-heading text-[length:var(--step-2)] text-heading group-hover:underline group-hover:underline-offset-4">
          <bdi>{t(o.label, locale)}</bdi>
        </span>
        <span>
          <bdi>{t(o.details, locale)}</bdi>
        </span>
        {c.showEnds && o.endsAt && (
          <span className="mt-1 font-bold text-brand-ink">{formatEnds(o.endsAt, locale)}</span>
        )}
      </span>
    </A>
  );
  return (
    <Section id="offers" config={c}>
      <SectionHead config={c} />
      {c.columns === "deck" ? (
        <Deck label={t(c.heading, locale)} width={620} radius={c.radius}>
          {offers.map((o) => (
            <Fragment key={o.id}>{card(o)}</Fragment>
          ))}
        </Deck>
      ) : c.columns === "slider" ? (
        <Slider label={t(c.heading, locale)} itemWidth="min(88vw, 520px)">
          {offers.map((o) => (
            <Fragment key={o.id}>{card(o)}</Fragment>
          ))}
        </Slider>
      ) : (
        <ul className={cn("grid gap-5", c.columns === "two" && "lg:grid-cols-2")}>
          {offers.map((o, i) => (
            <li
              key={o.id}
              className={cn("site-rise", c.columns === "two" && "lg:last:odd:col-span-2")}
              style={rise(i)}
            >
              {card(o)}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export const ticketsOffers = defineDesign<Config>({
  id: "offers-tickets",
  name: "كوبونات العروض",
  description:
    "كل عرض في شكل كوبون: قيمة الخصم كبيرة وبجوارها الشروط وما تبقى من الوقت. العرض المنتهي يختفي وحده.",
  needs: "offers",
  uses: ["offers"],
  Component: TicketsOffers,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "عروض سارية الآن", en: "Offers running now" },
    ticketBackground: { type: "tone", tone: "gradient-brand" },
    columns: "two",
    showEnds: true,
  },
  variants: [
    { id: "two", name: "كوبونان في الصف", config: {} },
    { id: "one", name: "كوبون بعرض الصفحة", config: { columns: "one" } },
    { id: "slider", name: "سلايدر كوبونات", config: { columns: "slider" } },
    { id: "deck", name: "كروت متراكبة", config: { columns: "deck" } },
  ],
  fields: sectionFields<Config>([
    { type: "boolean", key: "showEnds", label: "الوقت المتبقي", group: "content" },
    {
      type: "select",
      key: "columns",
      shape: true,
      label: "الكوبونات في الصف",
      group: "layout",
      options: [
        { value: "two", label: "اثنان" },
        { value: "one", label: "واحد" },
        { value: "slider", label: "سلايدر" },
        { value: "deck", label: "كروت متراكبة" },
      ],
    },
    { type: "background", key: "ticketBackground", label: "خلفية الكوبون", group: "style" },
  ]),
});
