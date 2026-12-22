"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { CalendarDays, ChevronDown, MapPin, Phone as PhoneIcon } from "lucide-react";
import type { ReactNode } from "react";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { t, type L10n } from "@/lib/website/types";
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
  WORDS,
  specialtyIcon,
  telHref,
  useBackground,
  waHref,
} from "../parts";
import { useSite, A } from "../site-root";
import {
  HEADER_DEFAULTS,
  MenuDialog,
  MenuLink,
  headerFields,
  type HeaderConfig,
  navGapCss,
} from "./shared";

interface Config extends HeaderConfig {
  directoryLabel: L10n;
  columns: "2" | "3" | "4";
  showDescriptions: boolean;
  showBranches: boolean;
  showDock: boolean;
}

const COLUMNS = { "2": "grid-cols-2", "3": "grid-cols-3", "4": "grid-cols-4" };

function DirectoryHeader({ config: c, data }: SectionProps<Config>) {
  const { locale, portal } = useSite();
  const band = useBackground(c.background);
  const { specialties, branches } = data;

  return (
    <>
      <header {...band} className={cn("z-40 border-b border-border", c.sticky && "sticky top-0")}>
        <Container maxWidth={c.maxWidth}>
          <PopoverPrimitive.Root>
            <PopoverPrimitive.Anchor asChild>
              <div className="flex items-center gap-5" style={{ height: c.height }}>
                <SiteLogo
                  data={data}
                  size={c.logoSize}
                  showName={c.showName}
                  className="max-lg:flex-1 lg:shrink-0 lg:whitespace-nowrap"
                />
                {specialties.length > 0 && (
                  <PopoverPrimitive.Trigger
                    className="group hidden min-h-11 items-center gap-2 whitespace-nowrap bg-secondary px-4 font-bold text-heading transition-colors [transition-duration:var(--motion-fast)] hover:bg-border lg:flex"
                    style={{ borderRadius: c.radius, fontSize: c.navSize }}
                  >
                    {t(c.directoryLabel, locale)}
                    <ChevronDown className="size-4 transition-transform [transition-duration:var(--motion-fast)] group-data-[state=open]:rotate-180" />
                  </PopoverPrimitive.Trigger>
                )}
                {/* A menu longer than the bar scrolls inside it and never pushes the button out. */}
                <nav className="site-slider hidden min-w-0 flex-1 overflow-x-auto lg:block">
                  <ul
                    className="flex w-max items-center"
                    style={{ gap: navGapCss(c.navGap), fontSize: c.navSize }}
                  >
                    {c.links.map((link, i) => (
                      <li key={i}>
                        <A
                          href={link.href}
                          className="flex min-h-11 items-center whitespace-nowrap text-text/85 transition-colors [transition-duration:var(--motion-fast)] hover:text-brand-ink"
                        >
                          {t(link.label, locale)}
                        </A>
                      </li>
                    ))}
                  </ul>
                </nav>
                {c.showLocale && <LocaleLink className="max-lg:hidden" />}
                <SchemeToggle />
                {c.showAccount && <AccountLink icon className="max-lg:hidden" />}
                {c.showPhone && data.phone && (
                  <Phone
                    number={data.phone}
                    className={cn(
                      "font-bold text-heading",
                      // A long menu needs the room; the number is also in the footer.
                      c.links.length > 5 ? "max-2xl:hidden" : "max-xl:hidden"
                    )}
                  />
                )}
                {c.showCta && (
                  <SiteButton
                    href={c.ctaHref}
                    look={c.ctaLook}
                    color={c.ctaColor}
                    radius={c.radius}
                    className={cn("max-sm:hidden", c.showDock && "max-lg:hidden")}
                  >
                    {t(c.ctaLabel, locale)}
                  </SiteButton>
                )}
                <MenuDialog
                  variant="side"
                  background={c.background}
                  header={<SiteLogo data={data} size={36} showName={c.showName} />}
                >
                  <nav className="flex-1">
                    {specialties.length > 0 && (
                      <details open className="group border-y border-border">
                        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-5 text-[length:var(--step-1)] font-bold text-heading [&::-webkit-details-marker]:hidden">
                          {t(c.directoryLabel, locale)}
                          <ChevronDown className="size-5 transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="grid grid-cols-2 gap-x-2 px-3 pb-3">
                          {specialties.map((s) => {
                            const Icon = specialtyIcon(s.icon);
                            return (
                              <A
                                key={s.id}
                                href="#services"
                                className="flex min-h-11 items-center gap-2 px-2 text-[length:var(--step-sm)]"
                              >
                                <Icon className="size-5 shrink-0 text-brand-ink" />
                                {t(s.name, locale)}
                              </A>
                            );
                          })}
                        </div>
                      </details>
                    )}
                    {c.links.map((link, i) => (
                      <MenuLink
                        key={i}
                        link={link}
                        className="flex min-h-12 items-center px-5 text-heading"
                      />
                    ))}
                  </nav>
                  {c.showLocale && <LocaleLink className="border-t border-border px-5 py-3" />}
                  {c.showAccount && <AccountLink className="border-t border-border px-5 py-3" />}
                </MenuDialog>
              </div>
            </PopoverPrimitive.Anchor>

            <PopoverPrimitive.Portal container={portal}>
              <PopoverPrimitive.Content
                sideOffset={8}
                collisionPadding={16}
                dir={locale === "ar" ? "rtl" : "ltr"}
                aria-label={t(c.directoryLabel, locale)}
                data-tone="surface"
                className="z-50 flex w-[var(--radix-popover-trigger-width)] origin-top overflow-hidden shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_24px_60px_-16px_rgb(0_0_0/0.3)] duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-2"
                style={{ borderRadius: c.radius }}
              >
                <ul className={cn("grid flex-1 content-start gap-1 p-4", COLUMNS[c.columns])}>
                  {specialties.map((s) => {
                    const Icon = specialtyIcon(s.icon);
                    return (
                      <li key={s.id}>
                        <A
                          href="#services"
                          className="flex items-start gap-3 p-3 transition-colors [transition-duration:var(--motion-fast)] hover:bg-secondary"
                          style={{ borderRadius: Math.max(0, c.radius - 6) }}
                        >
                          <Icon
                            className="mt-0.5 size-6 shrink-0 text-brand-ink"
                            strokeWidth={1.6}
                          />
                          <span>
                            <span className="block font-bold text-heading">
                              {t(s.name, locale)}
                            </span>
                            {c.showDescriptions && (
                              <span className="block text-[length:var(--step-sm)] text-muted-foreground">
                                {t(s.description, locale)}
                              </span>
                            )}
                          </span>
                        </A>
                      </li>
                    );
                  })}
                </ul>
                {c.showBranches && branches.length > 0 && (
                  <div data-tone="muted" className="w-72 shrink-0 p-6">
                    <p className="font-bold text-heading">{WORDS.branches[locale]}</p>
                    <ul className="mt-3 space-y-4">
                      {branches.map((b) => (
                        <li key={b.id}>
                          <A
                            href={b.mapsUrl}
                            className="flex items-center gap-2 hover:text-brand-ink"
                          >
                            <MapPin className="size-4 shrink-0 text-brand-ink" />
                            {t(b.name, locale)}
                          </A>
                          <Phone
                            number={b.phone}
                            className="ms-6 block w-fit text-[length:var(--step-sm)] text-muted-foreground"
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </PopoverPrimitive.Content>
            </PopoverPrimitive.Portal>
          </PopoverPrimitive.Root>
        </Container>
      </header>

      {c.showDock && (
        <div
          {...band}
          data-site-dock
          className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-border p-3 lg:hidden"
        >
          {data.phone && (
            <DockLink href={telHref(data.phone)} label={WORDS.call[locale]}>
              <PhoneIcon className="size-5" />
            </DockLink>
          )}
          {data.whatsapp && (
            <DockLink href={waHref(data.whatsapp)} label={WORDS.whatsapp[locale]}>
              <WhatsappIcon className="size-5" />
            </DockLink>
          )}
          {c.showCta && (
            <SiteButton
              href={c.ctaHref}
              look={c.ctaLook}
              color={c.ctaColor}
              radius={c.radius}
              className="flex-1"
            >
              <CalendarDays className="size-5" />
              {t(c.ctaLabel, locale)}
            </SiteButton>
          )}
        </div>
      )}
    </>
  );
}

function DockLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <A
      href={href}
      className="flex min-h-12 flex-col items-center justify-center px-3 text-[12px] leading-tight text-heading"
    >
      {children}
      {label}
    </A>
  );
}

export const directoryHeader = defineDesign<Config>({
  id: "header-directory",
  name: "دليل التخصصات",
  description:
    "زر واضح يفتح لوحة بكل التخصصات والفروع، وشريط ثابت أسفل الهاتف للاتصال والحجز. اختره لمركز به تخصصات كثيرة.",
  uses: ["contact", "specialties", "branches"],
  Component: DirectoryHeader,
  defaults: {
    ...HEADER_DEFAULTS,
    links: HEADER_DEFAULTS.links.filter((l) => l.href !== "#" && l.href !== "#branches"),
    navGap: 24,
    radius: 14,
    directoryLabel: { ar: "كل التخصصات", en: "All specialties" },
    columns: "3",
    showDescriptions: true,
    showBranches: true,
    showDock: true,
  },
  fields: headerFields<Config>([
    { type: "text", key: "directoryLabel", label: "نص زر التخصصات", group: "content" },
    { type: "boolean", key: "showDescriptions", label: "وصف قصير لكل تخصص", group: "content" },
    { type: "boolean", key: "showBranches", label: "الفروع داخل اللوحة", group: "content" },
    {
      type: "boolean",
      key: "showDock",
      label: "شريط الاتصال أسفل الهاتف",
      description: "اتصال وواتساب وحجز، ظاهر دائمًا على الهاتف والتابلت.",
      group: "layout",
    },
    {
      type: "select",
      key: "columns",
      label: "أعمدة التخصصات",
      group: "layout",
      options: [
        { value: "2", label: "عمودان" },
        { value: "3", label: "ثلاثة" },
        { value: "4", label: "أربعة" },
      ],
    },
  ]),
});
