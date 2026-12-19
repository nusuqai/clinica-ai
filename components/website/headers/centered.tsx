"use client";

import { Phone as PhoneIcon } from "lucide-react";
import type { LinkItem } from "@/lib/website/fields";
import { t, type Background } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import {
  Container,
  LocaleLink,
  Phone,
  SiteButton,
  SiteLogo,
  SocialLinks,
  WORDS,
  telHref,
  useBackground,
} from "../parts";
import { useSite } from "../site-root";
import { HEADER_DEFAULTS, MenuDialog, MenuLink, headerFields, type HeaderConfig } from "./shared";

interface Config extends HeaderConfig {
  arrangement: "split" | "stacked";
  menuBackground: Background;
}

function CenteredHeader({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const band = useBackground(c.background);
  const stacked = c.arrangement === "stacked";
  const half = Math.ceil(c.links.length / 2);

  const navList = (links: LinkItem[], className?: string) => (
    <ul
      className={cn("flex items-center", className)}
      style={{ gap: c.navGap, fontSize: c.navSize }}
    >
      {links.map((link, i) => (
        <li key={i}>
          <a
            href={link.href}
            className="flex min-h-11 items-center whitespace-nowrap text-heading underline decoration-transparent decoration-1 underline-offset-8 transition-colors [transition-duration:var(--motion-fast)] hover:decoration-current"
          >
            {t(link.label, locale)}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <header {...band} className={cn("z-40", c.sticky && "sticky top-0")}>
      <Container maxWidth={c.maxWidth}>
        <div
          className="grid grid-cols-[auto_1fr_auto] items-center gap-4 lg:grid-cols-[1fr_auto_1fr] lg:gap-10"
          style={{ minHeight: c.height }}
        >
          <div className="flex items-center">
            <MenuDialog
              variant="full"
              background={c.menuBackground}
              header={<SiteLogo data={data} size={36} showName={c.showName} />}
            >
              <nav className="flex flex-1 flex-col justify-center gap-1 px-6 py-8">
                {c.links.map((link, i) => (
                  <MenuLink
                    key={i}
                    link={link}
                    className="site-heading py-1.5 text-[length:var(--step-4)] text-heading"
                  />
                ))}
              </nav>
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border p-6">
                {c.showPhone && data.phone && <Phone number={data.phone} />}
                <SocialLinks data={data} />
                {c.showLocale && <LocaleLink />}
                {c.showCta && (
                  <SiteButton
                    href={c.ctaHref}
                    look={c.ctaLook}
                    color={c.ctaColor}
                    radius={c.radius}
                    size="lg"
                    className="w-full"
                  >
                    {t(c.ctaLabel, locale)}
                  </SiteButton>
                )}
              </div>
            </MenuDialog>
            <div className="hidden w-full lg:block">
              {stacked
                ? c.showPhone && data.phone && <Phone number={data.phone} />
                : navList(c.links.slice(0, half), "justify-end")}
            </div>
          </div>

          <SiteLogo
            data={data}
            size={c.logoSize}
            showName={c.showName}
            className={cn("justify-center", stacked && "lg:flex-col lg:gap-1")}
          />

          <div className="flex items-center justify-between gap-6">
            {!stacked && <div className="hidden lg:block">{navList(c.links.slice(half))}</div>}
            <div className={cn("flex items-center gap-4", stacked && "lg:ms-auto")}>
              {c.showLocale && <LocaleLink className="max-lg:hidden" />}
              {c.showCta && (
                <SiteButton
                  href={c.ctaHref}
                  look={c.ctaLook}
                  color={c.ctaColor}
                  radius={c.radius}
                  className="max-lg:hidden"
                >
                  {t(c.ctaLabel, locale)}
                </SiteButton>
              )}
              {data.phone && (
                <a
                  href={telHref(data.phone)}
                  aria-label={`${WORDS.call[locale]} ${data.phone}`}
                  className="flex size-11 items-center justify-center rounded-full text-heading lg:hidden"
                >
                  <PhoneIcon className="size-5" />
                </a>
              )}
            </div>
          </div>
        </div>
        {stacked && (
          <nav className="hidden pb-3 lg:block">{navList(c.links, "justify-center")}</nav>
        )}
      </Container>
    </header>
  );
}

export const centeredHeader = defineComponent<Config>({
  id: "header-centered",
  category: "header",
  name: "الشعار في المنتصف",
  description:
    "الشعار هو البطل في المنتصف والروابط على جانبيه، وعلى الهاتف قائمة تملأ الشاشة. اختره للتجميل والعيادات الراقية.",
  Component: CenteredHeader,
  defaults: {
    ...HEADER_DEFAULTS,
    showLocale: false,
    ctaLook: "outline",
    background: { type: "tone", tone: "page" },
    height: 92,
    logoSize: 48,
    radius: 0,
    maxWidth: 1320,
    arrangement: "split",
    menuBackground: { type: "tone", tone: "gradient-deep" },
  },
  fields: headerFields<Config>([
    {
      type: "select",
      key: "arrangement",
      label: "ترتيب الشعار والروابط",
      group: "layout",
      options: [
        { value: "split", label: "الروابط على الجانبين" },
        { value: "stacked", label: "الروابط تحت الشعار" },
      ],
    },
    {
      type: "background",
      key: "menuBackground",
      label: "خلفية قائمة الهاتف",
      group: "style",
    },
  ]),
});
