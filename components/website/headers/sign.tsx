"use client";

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
  isCurrent,
  navGapCss,
  type HeaderConfig,
} from "./shared";

interface Config extends HeaderConfig {
  signBackground: Background;
  drop: number;
}

function SignHeader({ config: c, data }: SectionProps<Config>) {
  const { locale, path } = useSite();
  const bar = useBackground(c.background);
  const sign = useBackground(c.signBackground);

  return (
    <header {...bar} className={cn("z-40 border-b border-border", c.sticky && "sticky top-0")}>
      <Container maxWidth={c.maxWidth}>
        <div className="flex items-center gap-5 xl:gap-8" style={{ height: c.height }}>
          {/* Hangs below the bar, like the sign over a clinic's door. */}
          <div
            {...sign}
            className="flex shrink-0 items-center self-start px-5 shadow-lg md:px-7"
            style={{
              ...sign.style,
              height: c.height + c.drop,
              borderEndStartRadius: c.radius,
              borderEndEndRadius: c.radius,
            }}
          >
            <SiteLogo data={data} size={c.logoSize} showName={c.showName} />
          </div>
          <nav className="site-slider hidden min-w-0 flex-1 overflow-x-auto lg:block">
            <ul
              className="flex w-max items-center"
              style={{ gap: navGapCss(c.navGap), fontSize: c.navSize }}
            >
              {c.links.map((link, i) => {
                const active = isCurrent(link.href, path);
                return (
                  <li key={i}>
                    <A
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center whitespace-nowrap transition-colors [transition-duration:var(--motion-fast)] hover:text-brand-ink",
                        active ? "font-bold text-brand-ink" : "text-text/85"
                      )}
                    >
                      {t(link.label, locale)}
                    </A>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="ms-auto flex shrink-0 items-center gap-3">
            {c.showLocale && <LocaleLink className="max-lg:hidden" />}
            <SchemeToggle />
            {c.showAccount && <AccountLink icon className="max-lg:hidden" />}
            {c.showPhone && data.phone && (
              <Phone number={data.phone} className="font-bold text-heading max-xl:hidden" />
            )}
            {c.showCta && (
              <SiteButton
                href={c.ctaHref}
                look={c.ctaLook}
                color={c.ctaColor}
                radius={c.radius * 0.6}
                className="max-sm:hidden"
              >
                {t(c.ctaLabel, locale)}
              </SiteButton>
            )}
            <MenuDialog
              variant="side"
              background={c.signBackground}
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
              <div className="flex items-center gap-6 px-5 py-3">
                {c.showLocale && <LocaleLink />}
                {c.showAccount && <AccountLink />}
              </div>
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
                    radius={c.radius * 0.6}
                    size="lg"
                    className="w-full"
                  >
                    {t(c.ctaLabel, locale)}
                  </SiteButton>
                )}
                <SocialLinks data={data} className="justify-center" />
              </div>
            </MenuDialog>
          </div>
        </div>
      </Container>
    </header>
  );
}

export const signHeader = defineDesign<Config>({
  id: "header-sign",
  name: "اليافطة المعلقة",
  description:
    "الشعار على لوحة ملونة تتدلى من الشريط مثل يافطة العيادة، وبجوارها القائمة. اختره ليكون الاسم أول ما يُرى.",
  uses: ["contact"],
  Component: SignHeader,
  defaults: {
    ...HEADER_DEFAULTS,
    height: 72,
    radius: 18,
    maxWidth: 1320,
    signBackground: { type: "tone", tone: "primary" },
    drop: 16,
  },
  variants: [{ id: "sign", name: "اليافطة المعلقة", config: {} }],
  fields: headerFields<Config>([
    { type: "background", key: "signBackground", label: "خلفية لوحة الشعار", group: "style" },
    {
      type: "number",
      key: "drop",
      label: "طول الجزء المتدلي",
      group: "layout",
      min: 0,
      max: 40,
      unit: "px",
    },
  ]),
});
