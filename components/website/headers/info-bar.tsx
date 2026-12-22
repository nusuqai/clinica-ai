"use client";

import { Clock, Phone as PhoneIcon } from "lucide-react";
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
  useBackground,
} from "../parts";
import { useSite, A } from "../site-root";
import {
  HEADER_DEFAULTS,
  MenuDialog,
  MenuLink,
  headerFields,
  type HeaderConfig,
  isCurrent,
} from "./shared";

interface Config extends HeaderConfig {
  showBar: boolean;
  showHours: boolean;
  showSocials: boolean;
  barBackground: Background;
  barHeight: number;
  navAlign: "start" | "center" | "end";
  activeLink: "line" | "pill" | "none";
}

const NAV_ALIGN = { start: "justify-start", center: "justify-center", end: "justify-end" };

function InfoBarHeader({ config: c, data }: SectionProps<Config>) {
  const { locale, path } = useSite();
  const main = useBackground(c.background);
  const bar = useBackground(c.barBackground);
  const hours = data.branches[0]?.hours[0];

  return (
    // Pulled up by the bar's height while sticky: the bar scrolls away and the
    // main row stays, with no scroll listener.
    <header
      className={cn("z-40", c.sticky && "sticky")}
      style={c.sticky ? { top: c.showBar ? -c.barHeight : 0 } : undefined}
    >
      {c.showBar && (
        <div {...bar} className="overflow-hidden text-[length:var(--step-sm)]">
          <Container
            maxWidth={c.maxWidth}
            className="flex items-center justify-between gap-6 whitespace-nowrap"
          >
            <div className="flex items-center gap-6" style={{ height: c.barHeight }}>
              {c.showPhone && data.phone && (
                <span className="flex items-center gap-2">
                  <PhoneIcon className="size-4 opacity-70" />
                  <Phone number={data.phone} />
                </span>
              )}
              {c.showHours && hours && (
                <span className="hidden items-center gap-2 md:flex">
                  <Clock className="size-4 opacity-70" />
                  {t(hours.days, locale)}: {t(hours.time, locale)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-4">
              {c.showSocials && <SocialLinks data={data} className="hidden md:flex" />}
              {c.showLocale && <LocaleLink />}
            </div>
          </Container>
        </div>
      )}

      <div {...main} className="border-b border-border">
        <Container maxWidth={c.maxWidth}>
          <div className="flex items-center gap-6 xl:gap-10" style={{ minHeight: c.height }}>
            <SiteLogo
              data={data}
              size={c.logoSize}
              showName={c.showName}
              className="max-lg:flex-1"
            />
            <nav className={cn("hidden flex-1 lg:flex", NAV_ALIGN[c.navAlign])}>
              <ul className="flex items-center" style={{ gap: c.navGap, fontSize: c.navSize }}>
                {c.links.map((link, i) => {
                  const active = isCurrent(link.href, path) && c.activeLink !== "none";
                  return (
                    <li key={i}>
                      <A
                        href={link.href}
                        aria-current={isCurrent(link.href, path) ? "page" : undefined}
                        className={cn(
                          "relative flex min-h-11 items-center whitespace-nowrap transition-colors [transition-duration:var(--motion-fast)] hover:text-brand-ink",
                          active ? "font-bold text-brand-ink" : "text-text/85",
                          active && c.activeLink === "pill" && "rounded-full bg-secondary px-4",
                          c.activeLink === "line" &&
                            "before:absolute before:inset-x-0 before:bottom-1 before:h-0.5 before:scale-x-0 before:bg-current before:transition-transform before:[transition-duration:var(--motion-fast)] hover:before:scale-x-100 ltr:before:origin-left rtl:before:origin-right",
                          active && c.activeLink === "line" && "before:scale-x-100"
                        )}
                      >
                        {t(link.label, locale)}
                      </A>
                    </li>
                  );
                })}
              </ul>
            </nav>
            {c.showLocale && !c.showBar && <LocaleLink className="max-lg:hidden" />}
            <SchemeToggle />
            {c.showAccount && <AccountLink icon className="max-lg:hidden" />}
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
              variant="side"
              background={c.background}
              header={<SiteLogo data={data} size={36} showName={c.showName} />}
            >
              <nav className="flex flex-col border-t border-border">
                {c.links.map((link, i) => (
                  <MenuLink
                    key={i}
                    link={link}
                    className="flex min-h-14 items-center border-b border-border px-5 text-[length:var(--step-1)] text-heading"
                  />
                ))}
              </nav>
              {c.showAccount && <AccountLink className="px-5 py-3" />}
              <div className="mt-auto space-y-4 p-5">
                {c.showPhone && data.phone && (
                  <Phone
                    number={data.phone}
                    className="block text-center text-[length:var(--step-1)]"
                  />
                )}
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
                {c.showSocials && <SocialLinks data={data} className="justify-center" />}
              </div>
            </MenuDialog>
          </div>
        </Container>
      </div>
    </header>
  );
}

export const infoBarHeader = defineDesign<Config>({
  id: "header-info-bar",
  name: "شريط المعلومات",
  description:
    "صفّان: شريط علوي للهاتف والمواعيد والتواصل، وتحته الشعار والقائمة. اختره لعيادة يتصل بها المرضى كثيرًا.",
  uses: ["contact", "branches"],
  Component: InfoBarHeader,
  defaults: {
    ...HEADER_DEFAULTS,
    showBar: true,
    showHours: true,
    showSocials: true,
    barBackground: { type: "tone", tone: "primary" },
    barHeight: 44,
    navAlign: "center",
    activeLink: "line",
  },
  fields: headerFields<Config>([
    { type: "boolean", key: "showBar", label: "الشريط العلوي", group: "content" },
    {
      type: "boolean",
      key: "showHours",
      label: "مواعيد العمل في الشريط",
      group: "content",
      when: { key: "showBar", in: [true] },
    },
    { type: "boolean", key: "showSocials", label: "روابط التواصل الاجتماعي", group: "content" },
    {
      type: "select",
      key: "navAlign",
      label: "مكان القائمة",
      group: "layout",
      options: [
        { value: "start", label: "بجوار الشعار" },
        { value: "center", label: "في المنتصف" },
        { value: "end", label: "بجوار الزر" },
      ],
    },
    {
      type: "background",
      key: "barBackground",
      label: "خلفية الشريط العلوي",
      group: "style",
      when: { key: "showBar", in: [true] },
    },
    {
      type: "select",
      key: "activeLink",
      label: "تمييز الصفحة الحالية",
      group: "style",
      options: [
        { value: "line", label: "خط سفلي" },
        { value: "pill", label: "خلفية" },
        { value: "none", label: "بدون" },
      ],
    },
    {
      type: "number",
      key: "barHeight",
      label: "ارتفاع الشريط العلوي",
      group: "layout",
      min: 40,
      max: 64,
      unit: "px",
      advanced: true,
      when: { key: "showBar", in: [true] },
    },
  ]),
});
