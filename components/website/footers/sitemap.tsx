"use client";

import type { ReactNode } from "react";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import {
  Container,
  Phone,
  SiteLogo,
  SocialLinks,
  WORDS,
  rise,
  useBackground,
  useInView,
  waHref,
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
  linksTitle: L10n;
  showSpecialties: boolean;
  specialtiesTitle: L10n;
  showHours: boolean;
  showTagline: boolean;
  brandWidth: "narrow" | "wide";
}

function Column({ title, index, children }: { title: string; index: number; children: ReactNode }) {
  return (
    <div className="site-rise" style={rise(index)}>
      <h2 className="site-heading mb-4 text-[length:var(--step-1)] text-heading">{title}</h2>
      {children}
    </div>
  );
}

function SitemapFooter({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const band = useBackground(c.background);
  const view = useInView<HTMLElement>();
  const main = data.branches[0];

  return (
    <footer {...band} {...view}>
      <Container maxWidth={c.maxWidth}>
        <div
          className={cn(
            "grid gap-10 lg:flex lg:gap-16",
            "sm:grid-cols-2 [&>*:first-child]:sm:col-span-2"
          )}
          style={{ paddingBlock: c.paddingY }}
        >
          <div
            className={cn(
              "site-rise shrink-0",
              c.brandWidth === "wide" ? "lg:w-[34%]" : "lg:w-[22%]"
            )}
          >
            <SiteLogo data={data} size={52} showName={c.showName} />
            {c.showTagline && (
              <p className="mt-5 max-w-[36ch] text-[length:var(--step-1)] leading-relaxed">
                {t(data.tagline, locale)}
              </p>
            )}
            {c.showSocials && <SocialLinks data={data} className="-ms-2.5 mt-5" />}
          </div>

          <div className="contents lg:flex lg:flex-1 lg:justify-between lg:gap-10">
            <Column title={t(c.linksTitle, locale)} index={1}>
              <FooterLinks links={c.links} />
            </Column>

            {c.showSpecialties && data.specialties.length > 0 && (
              <Column title={t(c.specialtiesTitle, locale)} index={2}>
                <FooterLinks
                  links={data.specialties.map((s) => ({ label: s.name, href: "#services" }))}
                  className={cn(data.specialties.length > 6 && "grid grid-cols-2 gap-x-8")}
                />
              </Column>
            )}

            <Column title={WORDS.contact[locale]} index={3}>
              <div className="space-y-2">
                {data.phone && (
                  <Phone
                    number={data.phone}
                    className="block w-fit text-[length:var(--step-1)] font-bold text-heading"
                  />
                )}
                {data.whatsapp && (
                  <A
                    href={waHref(data.whatsapp)}
                    className="flex min-h-9 w-fit items-center gap-2 hover:text-brand-ink"
                  >
                    <WhatsappIcon className="size-5" />
                    {WORDS.whatsapp[locale]}
                  </A>
                )}
                {data.email && (
                  <A href={`mailto:${data.email}`} className="block w-fit hover:text-brand-ink">
                    {data.email}
                  </A>
                )}
              </div>
              {c.showHours && main && (
                <Hours
                  branch={main}
                  className="mt-5 min-w-56 border-t border-border pt-5 text-[length:var(--step-sm)]"
                />
              )}
            </Column>
          </div>
        </div>
        <Copyright data={data} legal={c.legal} className="border-t border-border py-6" />
      </Container>
    </footer>
  );
}

export const sitemapFooter = defineDesign<Config>({
  id: "footer-sitemap",
  name: "خريطة الموقع",
  description:
    "أعمدة منظمة: العيادة، الروابط، التخصصات، والتواصل مع المواعيد. اختره لموقع به أقسام كثيرة.",
  uses: ["contact", "branches", "specialties"],
  Component: SitemapFooter,
  defaults: {
    ...FOOTER_DEFAULTS,
    showName: true,
    linksTitle: { ar: "روابط سريعة", en: "Quick links" },
    showSpecialties: true,
    specialtiesTitle: { ar: "التخصصات", en: "Specialties" },
    showHours: true,
    showTagline: true,
    brandWidth: "wide",
  },
  fields: footerFields<Config>([
    LOGO_NAME_FIELD,
    { type: "text", key: "linksTitle", label: "عنوان عمود الروابط", group: "content" },
    { type: "boolean", key: "showTagline", label: "نبذة العيادة", group: "content" },
    { type: "boolean", key: "showSpecialties", label: "عمود التخصصات", group: "content" },
    {
      type: "text",
      key: "specialtiesTitle",
      label: "عنوان عمود التخصصات",
      group: "content",
      when: { key: "showSpecialties", in: [true] },
    },
    { type: "boolean", key: "showHours", label: "مواعيد الفرع الرئيسي", group: "content" },
    {
      type: "select",
      key: "brandWidth",
      label: "مساحة عمود العيادة",
      group: "layout",
      options: [
        { value: "narrow", label: "ضيق" },
        { value: "wide", label: "واسع" },
      ],
    },
  ]),
});
