"use client";

import type { Field, LinkItem } from "@/lib/website/fields";
import { t, type Background, type L10n, type SiteBranch, type SiteData } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { WORDS } from "../parts";
import { useSite, A } from "../site-root";

/** Options every footer has. */
export interface FooterConfig {
  links: LinkItem[];
  showSocials: boolean;
  legal: L10n;
  background: Background;
  maxWidth: number;
  paddingY: number;
  radius: number;
}

export const FOOTER_DEFAULTS: FooterConfig = {
  links: [
    { label: { ar: "الأطباء", en: "Doctors" }, href: "#doctors" },
    { label: { ar: "الخدمات والأسعار", en: "Services and prices" }, href: "#services" },
    { label: { ar: "الباقات", en: "Packages" }, href: "#packages" },
    { label: { ar: "الأسئلة الشائعة", en: "Questions" }, href: "#faq" },
    { label: { ar: "سياسة الخصوصية", en: "Privacy policy" }, href: "#privacy" },
  ],
  showSocials: true,
  legal: { ar: "", en: "" },
  background: { type: "tone", tone: "primary" },
  maxWidth: 1240,
  paddingY: 72,
  radius: 14,
};

/** For the footers that show the logo. */
export const LOGO_NAME_FIELD = {
  type: "boolean",
  key: "showName",
  label: "اسم العيادة بجوار الشعار",
  description: "أخفِه إذا كان الشعار نفسه يحمل الاسم.",
  group: "content",
} as const;

type FooterField = Field & { key: keyof FooterConfig };

const FOOTER_FIELDS: FooterField[] = [
  { type: "links", key: "links", label: "الروابط", group: "content", max: 10 },
  { type: "boolean", key: "showSocials", label: "روابط التواصل الاجتماعي", group: "content" },
  {
    type: "text",
    key: "legal",
    label: "سطر إضافي بجوار الحقوق",
    description: "مثل رقم الترخيص أو السجل التجاري. اتركه فارغًا لإخفائه.",
    group: "content",
  },
  { type: "background", key: "background", label: "الخلفية", group: "style" },
  {
    type: "number",
    key: "maxWidth",
    label: "أقصى عرض للمحتوى",
    group: "layout",
    min: 960,
    max: 1600,
    step: 10,
    unit: "px",
    advanced: true,
  },
  {
    type: "number",
    key: "paddingY",
    label: "المسافة أعلى وأسفل",
    group: "layout",
    min: 24,
    max: 160,
    step: 4,
    unit: "px",
    advanced: true,
  },
  {
    type: "number",
    key: "radius",
    label: "استدارة الزوايا",
    group: "style",
    min: 0,
    max: 40,
    unit: "px",
    advanced: true,
  },
];

export const footerFields = <C extends FooterConfig>(own: (Field & { key: keyof C & string })[]) =>
  [...FOOTER_FIELDS, ...own] as (Field & { key: keyof C & string })[];

export function Copyright({ data, legal, className }: { data: SiteData; legal: L10n } & ClassName) {
  const { locale } = useSite();
  return (
    <p className={cn("text-[length:var(--step-sm)] text-muted-foreground", className)}>
      © {new Date().getFullYear()} {t(data.name, locale)}. {WORDS.rights[locale]}.{" "}
      {t(legal, locale)}
    </p>
  );
}

export function FooterLinks({ links, className }: { links: LinkItem[] } & ClassName) {
  const { locale } = useSite();
  return (
    <ul className={className}>
      {links.map((link, i) => (
        <li key={i}>
          <A
            href={link.href}
            className="inline-flex min-h-9 items-center transition-colors [transition-duration:var(--motion-fast)] hover:text-brand-ink"
          >
            {t(link.label, locale)}
          </A>
        </li>
      ))}
    </ul>
  );
}

export function Hours({ branch, className }: { branch: SiteBranch } & ClassName) {
  const { locale } = useSite();
  return (
    <dl className={cn("space-y-1", className)}>
      {branch.hours.map((h, i) => (
        <div key={i} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{t(h.days, locale)}</dt>
          <dd className="whitespace-nowrap">{t(h.time, locale)}</dd>
        </div>
      ))}
    </dl>
  );
}

interface ClassName {
  className?: string;
}
