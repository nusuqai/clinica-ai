"use client";

import { Menu, Phone as PhoneIcon, X } from "lucide-react";
import { useState } from "react";
import { t } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import {
  AccountLink,
  LocaleLink,
  SchemeToggle,
  SiteButton,
  SiteLogo,
  WORDS,
  telHref,
  useBackground,
} from "../parts";
import { useSite, A } from "../site-root";
import {
  HEADER_DEFAULTS,
  IconButton,
  headerFields,
  type HeaderConfig,
  isCurrent,
  navGapCss,
} from "./shared";

interface Config extends HeaderConfig {
  overlay: boolean;
  opacity: number;
  offset: number;
  shadow: "none" | "soft" | "strong";
}

const SHADOWS = {
  none: "border border-border",
  soft: "shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_8px_24px_-8px_rgb(0_0_0/0.16)]",
  strong: "shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_18px_48px_-12px_rgb(0_0_0/0.36)]",
};

function FloatingHeader({ config: c, data }: SectionProps<Config>) {
  const { locale, path } = useSite();
  const { style, ...band } = useBackground(c.background);
  const [open, setOpen] = useState(false);
  // Only a plain tone can be see-through; gradients and exact colours stay solid.
  const translucent = c.opacity < 100 && !style && !band["data-tone"]?.startsWith("gradient");
  const innerRadius = Math.max(0, c.radius - 12);

  return (
    <header
      className={cn("z-40 px-3 md:px-6", c.sticky ? "sticky" : "relative")}
      style={{
        top: c.sticky ? 0 : undefined,
        paddingTop: c.offset,
        // Over the hero: take no space, so the page starts behind the capsule.
        height: c.overlay ? c.offset : undefined,
        marginBottom: c.overlay ? -c.offset : undefined,
      }}
    >
      <div
        {...band}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className={cn(
          "mx-auto overflow-hidden",
          SHADOWS[c.shadow],
          translucent && "backdrop-blur-xl"
        )}
        style={{
          ...style,
          maxWidth: c.maxWidth,
          borderRadius: c.radius,
          ...(translucent && { backgroundColor: `rgb(var(--canvas) / ${c.opacity}%)` }),
        }}
      >
        <div className="flex items-center gap-4 px-3 md:px-4" style={{ height: c.height }}>
          <SiteLogo
            data={data}
            size={c.logoSize}
            showName={c.showName}
            className="max-lg:flex-1 lg:min-w-44 lg:shrink-0"
          />
          <nav className="site-slider hidden min-w-0 flex-1 overflow-x-auto lg:block">
            <ul
              className="mx-auto flex w-max items-center"
              style={{ gap: navGapCss(c.navGap), fontSize: c.navSize }}
            >
              {c.links.map((link, i) => (
                <li key={i}>
                  <A
                    href={link.href}
                    aria-current={isCurrent(link.href, path) ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center whitespace-nowrap px-1.5 transition-colors [transition-duration:var(--motion-fast)] hover:bg-secondary xl:px-4",
                      isCurrent(link.href, path)
                        ? "bg-secondary font-bold text-heading"
                        : "text-text/85"
                    )}
                    style={{ borderRadius: c.radius }}
                  >
                    {t(link.label, locale)}
                  </A>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center justify-end gap-2 lg:min-w-44 lg:shrink-0">
            {c.showLocale && <LocaleLink className="px-2 max-lg:hidden" />}
            <SchemeToggle />
            {c.showAccount && <AccountLink icon className="max-lg:hidden" />}
            {c.showPhone && data.phone && (
              <A
                href={telHref(data.phone)}
                aria-label={`${WORDS.call[locale]} ${data.phone}`}
                className="flex size-11 items-center justify-center rounded-full text-heading transition-colors hover:bg-secondary"
              >
                <PhoneIcon className="size-5" />
              </A>
            )}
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
            <IconButton
              label={open ? WORDS.close[locale] : WORDS.menu[locale]}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
              className="lg:hidden"
            >
              {open ? <X className="size-6" /> : <Menu className="size-6" />}
            </IconButton>
          </div>
        </div>

        {/* On phones the capsule itself grows to hold the menu. */}
        <div
          inert={!open}
          className={cn(
            "grid transition-[grid-template-rows] [transition-duration:var(--motion-slow)] [transition-timing-function:var(--motion-ease)] lg:hidden",
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <nav className="grid grid-cols-2 gap-2 p-3 pt-1">
              {c.links.map((link, i) => (
                <A
                  key={i}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-14 items-center bg-secondary px-4 font-bold text-heading"
                  style={{ borderRadius: innerRadius }}
                >
                  {t(link.label, locale)}
                </A>
              ))}
            </nav>
            <div className="flex items-center gap-3 p-3 pt-1">
              {c.showCta && (
                <SiteButton
                  href={c.ctaHref}
                  look={c.ctaLook}
                  color={c.ctaColor}
                  radius={innerRadius}
                  className="flex-1"
                >
                  {t(c.ctaLabel, locale)}
                </SiteButton>
              )}
              {c.showLocale && <LocaleLink className="px-3" />}
              {c.showAccount && <AccountLink className="px-3" />}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export const floatingHeader = defineDesign<Config>({
  id: "header-floating",
  name: "الكبسولة العائمة",
  description:
    "شريط منفصل عن حواف الشاشة يطفو فوق الصورة الرئيسية. اختره لموقع حديث يبدأ بصورة كبيرة.",
  uses: ["contact"],
  Component: FloatingHeader,
  defaults: {
    ...HEADER_DEFAULTS,
    maxWidth: 1180,
    height: 68,
    logoSize: 40,
    navGap: 2,
    radius: 34,
    overlay: true,
    opacity: 88,
    offset: 12,
    shadow: "soft",
  },
  fields: headerFields<Config>([
    {
      type: "boolean",
      key: "overlay",
      label: "يطفو فوق أول قسم",
      description: "عند إيقافه يبدأ أول قسم أسفل الشريط.",
      group: "layout",
    },
    {
      type: "select",
      key: "shadow",
      label: "الظل",
      group: "style",
      options: [
        { value: "none", label: "إطار فقط" },
        { value: "soft", label: "ناعم" },
        { value: "strong", label: "واضح" },
      ],
    },
    {
      type: "number",
      key: "opacity",
      label: "كثافة الخلفية",
      description: "أقل من 100 تجعل الشريط زجاجيًا. تعمل مع الخلفيات ذات اللون الواحد من اللوحة.",
      group: "style",
      min: 60,
      max: 100,
      unit: "%",
    },
    {
      type: "number",
      key: "offset",
      label: "البعد عن أعلى الشاشة",
      group: "layout",
      min: 0,
      max: 48,
      unit: "px",
      advanced: true,
    },
  ]),
});
