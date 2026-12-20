"use client";

import type { CSSProperties } from "react";
import { t, type Background } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import { rise, useBackground } from "../parts";
import { useSite } from "../site-root";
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
  columns: "one" | "two";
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

  return (
    <Section id="offers" config={c}>
      <SectionHead config={c} />
      <ul className={cn("grid gap-5", c.columns === "two" && "lg:grid-cols-2")}>
        {offers.map((o, i) => (
          <li
            key={o.id}
            className={cn("site-rise", c.columns === "two" && "lg:last:odd:col-span-2")}
            style={rise(i)}
          >
            <a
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
                  {t(o.label, locale)}
                </span>
                <span>{t(o.details, locale)}</span>
                {c.showEnds && o.endsAt && (
                  <span className="mt-1 font-bold text-brand-ink">
                    {formatEnds(o.endsAt, locale)}
                  </span>
                )}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export const ticketsOffers = defineComponent<Config>({
  id: "offers-tickets",
  category: "offers",
  name: "كوبونات العروض",
  description:
    "كل عرض في شكل كوبون: قيمة الخصم كبيرة وبجوارها الشروط وما تبقى من الوقت. العرض المنتهي يختفي وحده.",
  needs: "offers",
  Component: TicketsOffers,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "عروض سارية الآن", en: "Offers running now" },
    ticketBackground: { type: "tone", tone: "gradient-brand" },
    columns: "two",
    showEnds: true,
  },
  fields: sectionFields<Config>([
    { type: "boolean", key: "showEnds", label: "الوقت المتبقي", group: "content" },
    {
      type: "select",
      key: "columns",
      label: "الكوبونات في الصف",
      group: "layout",
      options: [
        { value: "two", label: "اثنان" },
        { value: "one", label: "واحد" },
      ],
    },
    { type: "background", key: "ticketBackground", label: "خلفية الكوبون", group: "style" },
  ]),
});
