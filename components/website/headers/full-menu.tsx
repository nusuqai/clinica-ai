"use client";

import { Menu } from "lucide-react";
import { t, type Background } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import {
  AccountLink,
  Container,
  LocaleLink,
  SchemeToggle,
  Phone,
  SiteButton,
  SiteLogo,
  SocialLinks,
  WORDS,
  useBackground,
} from "../parts";
import { useSite } from "../site-root";
import { HEADER_DEFAULTS, MenuDialog, MenuLink, headerFields, type HeaderConfig } from "./shared";

interface Config extends HeaderConfig {
  menuBackground: Background;
  showBranches: boolean;
}

function FullMenuHeader({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const band = useBackground(c.background);

  return (
    <header {...band} className={cn("z-40", c.sticky && "sticky top-0")}>
      <Container maxWidth={c.maxWidth}>
        <div className="flex items-center gap-3 sm:gap-5" style={{ height: c.height }}>
          <SiteLogo data={data} size={c.logoSize} showName={c.showName} className="me-auto" />
          {c.showPhone && data.phone && (
            <Phone number={data.phone} className="font-bold text-heading max-md:hidden" />
          )}
          <SchemeToggle />
          {c.showAccount && <AccountLink icon className="max-sm:hidden" />}
          {c.showCta && (
            <SiteButton
              href={c.ctaHref}
              look={c.ctaLook}
              color={c.ctaColor}
              radius={c.radius}
              className="max-sm:hidden"
            >
              {t(c.ctaLabel, locale)}
            </SiteButton>
          )}
          <MenuDialog
            variant="full"
            background={c.menuBackground}
            header={<SiteLogo data={data} size={c.logoSize} showName={c.showName} />}
            trigger={
              <button
                type="button"
                className="inline-flex min-h-11 shrink-0 items-center gap-2.5 bg-secondary px-5 font-bold text-heading transition-colors [transition-duration:var(--motion-fast)] hover:bg-border"
                style={{ borderRadius: c.radius, fontSize: c.navSize }}
              >
                <Menu aria-hidden className="size-5" />
                {WORDS.menu[locale]}
              </button>
            }
          >
            <div className="mx-auto grid w-full max-w-[1240px] flex-1 content-center gap-12 px-5 py-8 md:px-8 lg:grid-cols-[1.5fr_1fr] lg:items-center lg:gap-20">
              <nav className="flex flex-col items-start">
                {c.links.map((link, i) => (
                  <MenuLink
                    key={i}
                    link={link}
                    className="site-heading py-1.5 text-[length:var(--step-5)] leading-tight text-heading transition-colors [transition-duration:var(--motion-fast)] hover:text-brand-ink"
                  />
                ))}
              </nav>
              <div className="space-y-7">
                {c.showBranches && data.branches.length > 0 && (
                  <ul className="space-y-5">
                    {data.branches.slice(0, 3).map((b) => (
                      <li key={b.id}>
                        <p className="site-heading text-[length:var(--step-1)] text-heading">
                          {t(b.name, locale)}
                        </p>
                        <p>{t(b.address, locale)}</p>
                        {b.phone && <Phone number={b.phone} className="font-bold" />}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-5">
                  {c.showLocale && <LocaleLink />}
                  {c.showAccount && <AccountLink />}
                  <SocialLinks data={data} className="ms-auto" />
                </div>
                {c.showCta && (
                  <SiteButton
                    href={c.ctaHref}
                    look={c.ctaLook}
                    color={c.ctaColor}
                    radius={c.radius}
                    size="lg"
                    className="w-full sm:hidden"
                  >
                    {t(c.ctaLabel, locale)}
                  </SiteButton>
                )}
              </div>
            </div>
          </MenuDialog>
        </div>
      </Container>
    </header>
  );
}

export const fullMenuHeader = defineDesign<Config>({
  id: "header-full-menu",
  name: "قائمة تملأ الشاشة",
  description:
    "شريط هادئ: الشعار وزر الحجز وزر القائمة فقط، والقائمة تفتح بحجم الشاشة ومعها الفروع. اختره لموقع أنيق قليل الصفحات.",
  uses: ["contact", "branches"],
  Component: FullMenuHeader,
  defaults: {
    ...HEADER_DEFAULTS,
    background: { type: "tone", tone: "page" },
    height: 84,
    logoSize: 46,
    radius: 99,
    maxWidth: 1320,
    menuBackground: { type: "tone", tone: "gradient-deep" },
    showBranches: true,
  },
  variants: [{ id: "full-menu", name: "قائمة تملأ الشاشة", config: {} }],
  fields: headerFields<Config>([
    { type: "boolean", key: "showBranches", label: "الفروع داخل القائمة", group: "content" },
    { type: "background", key: "menuBackground", label: "خلفية القائمة", group: "style" },
  ]),
});
