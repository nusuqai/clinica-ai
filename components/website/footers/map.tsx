"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { ExternalLink, MapPin } from "lucide-react";
import { useState } from "react";
import { t, type Background, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import {
  Container,
  Phone,
  SiteButton,
  SiteLogo,
  SocialLinks,
  WORDS,
  tabIds,
  useBackground,
  useInView,
} from "../parts";
import { useSite, A } from "../site-root";
import {
  Copyright,
  FOOTER_DEFAULTS,
  LOGO_NAME_FIELD,
  FooterLinks,
  Hours,
  footerFields,
  type FooterConfig,
} from "./shared";

interface Config extends FooterConfig {
  showName: boolean;
  heading: L10n;
  mapSide: "start" | "end";
  mapHeight: number;
  cardBackground: Background;
}

/**
 * Stand-in for the map: a drawn street pattern in the palette's colours, with a
 * link to the real map. Nothing from Google loads until the visitor asks.
 */
function MapPattern() {
  return (
    <svg
      aria-hidden
      className="absolute inset-0 size-full text-text"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 800 520"
      fill="none"
    >
      <path
        d="M-20 400C160 350 240 470 420 420S700 300 830 360V540H-20Z"
        className="fill-accent/25"
      />
      <g stroke="currentColor" strokeLinecap="round" className="opacity-[0.16]">
        <path strokeWidth="18" d="M-20 150 820 70M250-20 330 540M-20 330 820 240" />
        <path
          strokeWidth="7"
          d="M90-20 150 540M430-20 500 540M600-20 660 540M740-20 790 540M-20 60 820-10M-20 240 820 155M-20 420 820 330"
        />
      </g>
    </svg>
  );
}

function MapFooter({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const band = useBackground(c.background);
  const card = useBackground(c.cardBackground);
  const view = useInView<HTMLElement>();
  const [branchId, setBranchId] = useState(data.branches[0]?.id ?? "");

  return (
    <footer {...band} {...view}>
      <Container maxWidth={c.maxWidth}>
        {data.branches.length > 0 && (
          <TabsPrimitive.Root
            value={branchId}
            onValueChange={setBranchId}
            dir={locale === "ar" ? "rtl" : "ltr"}
            style={{ paddingBlock: c.paddingY }}
          >
            <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="site-heading text-[length:var(--step-4)] text-heading">
                {t(c.heading, locale)}
              </h2>
              {data.branches.length > 1 && (
                <TabsPrimitive.List
                  aria-label={WORDS.branches[locale]}
                  className="flex flex-wrap gap-2"
                >
                  {data.branches.map((b) => (
                    <TabsPrimitive.Trigger
                      key={b.id}
                      value={b.id}
                      {...tabIds("map", b.id).trigger}
                      className="min-h-11 border border-border px-5 transition-colors [transition-duration:var(--motion-fast)] hover:bg-secondary data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                      style={{ borderRadius: c.radius }}
                    >
                      {t(b.name, locale)}
                    </TabsPrimitive.Trigger>
                  ))}
                </TabsPrimitive.List>
              )}
            </div>

            {data.branches.map((b) => (
              <TabsPrimitive.Content
                key={b.id}
                value={b.id}
                {...tabIds("map", b.id).panel}
                className={cn(
                  "grid overflow-hidden",
                  c.mapSide === "end" ? "lg:grid-cols-[1fr_1.7fr]" : "lg:grid-cols-[1.7fr_1fr]"
                )}
                style={{ borderRadius: c.radius * 1.6 }}
              >
                <A
                  href={b.mapsUrl}
                  className={cn(
                    "group relative block min-h-[260px] overflow-hidden bg-secondary",
                    c.mapSide === "end" && "lg:order-2"
                  )}
                  style={{ height: `min(${c.mapHeight}px, 80vw)` }}
                >
                  <MapPattern />
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                    <MapPin
                      className="size-14 fill-primary text-primary-foreground"
                      strokeWidth={1.2}
                    />
                    <span
                      className="flex min-h-11 items-center gap-2 bg-surface px-5 font-bold text-heading group-hover:underline"
                      style={{ borderRadius: c.radius }}
                    >
                      {WORDS.directions[locale]}
                      <ExternalLink className="size-4 rtl:-scale-x-100" />
                    </span>
                  </span>
                </A>
                <div {...card} className="flex flex-col p-7 lg:p-9">
                  <h3 className="site-heading text-[length:var(--step-2)] text-heading">
                    {t(b.name, locale)}
                  </h3>
                  <p className="mt-2">{t(b.address, locale)}</p>
                  <Phone
                    number={b.phone}
                    className="mt-5 w-fit text-[length:var(--step-2)] font-bold text-heading"
                  />
                  <Hours branch={b} className="my-6 border-t border-border pt-6" />
                  <SiteButton href="#book" radius={c.radius} size="lg" className="mt-auto w-full">
                    {locale === "ar" ? "احجز في هذا الفرع" : "Book at this branch"}
                  </SiteButton>
                </div>
              </TabsPrimitive.Content>
            ))}
          </TabsPrimitive.Root>
        )}

        <div className="flex flex-col gap-5 border-t border-border py-7 lg:flex-row lg:items-center lg:justify-between">
          <SiteLogo data={data} size={38} showName={c.showName} />
          <FooterLinks links={c.links} className="flex flex-wrap gap-x-6" />
          {c.showSocials && <SocialLinks data={data} className="-ms-2.5 lg:ms-0" />}
        </div>
        <Copyright data={data} legal={c.legal} className="pb-7" />
      </Container>
    </footer>
  );
}

export const mapFooter = defineDesign<Config>({
  id: "footer-map",
  name: "الخريطة والعنوان",
  description:
    "مساحة خريطة كبيرة بجوار بطاقة الفرع، مع التنقل بين الفروع. اختره عندما يسأل المرضى كثيرًا عن المكان.",
  uses: ["contact", "branches"],
  Component: MapFooter,
  defaults: {
    ...FOOTER_DEFAULTS,
    showName: true,
    background: { type: "tone", tone: "page" },
    heading: { ar: "كيف تصل إلينا", en: "How to find us" },
    mapSide: "end",
    mapHeight: 460,
    cardBackground: { type: "tone", tone: "primary" },
  },
  fields: footerFields<Config>([
    LOGO_NAME_FIELD,
    { type: "text", key: "heading", label: "العنوان", group: "content" },
    {
      type: "select",
      key: "mapSide",
      label: "مكان الخريطة",
      group: "layout",
      options: [
        { value: "start", label: "قبل بطاقة الفرع" },
        { value: "end", label: "بعد بطاقة الفرع" },
      ],
    },
    {
      type: "background",
      key: "cardBackground",
      label: "خلفية بطاقة الفرع",
      group: "style",
    },
    {
      type: "number",
      key: "mapHeight",
      label: "ارتفاع الخريطة",
      group: "layout",
      min: 280,
      max: 720,
      step: 10,
      unit: "px",
      advanced: true,
    },
  ]),
});
