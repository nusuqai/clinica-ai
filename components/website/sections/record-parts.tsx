"use client";

import type { ReactNode } from "react";
import { WHATSAPP_ACTION, Forward } from "./kit";
import { bookLink, whatsappLink } from "@/lib/website/links";
import {
  t,
  type Background,
  type L10n,
  type RecordKind,
  type SiteData,
  type SiteDoctor,
  type SiteService,
} from "@/lib/website/types";
import { SiteButton } from "../parts";
import { A, useCurrentRecord, useSite } from "../site-root";
import { SIZE_FIELDS, type FieldOf } from "./shared";

/** What the page of a service and the page of a doctor have in common. */

export interface RecordConfig {
  buttonLabel: L10n;
  whatsappLabel: L10n;
  background: Background;
  accentColor: string | null;
  maxWidth: number;
  paddingY: number;
  radius: number;
}

export const RECORD_DEFAULTS: RecordConfig = {
  buttonLabel: { ar: "احجز موعدك", en: "Book a visit" },
  whatsappLabel: { ar: "اسأل على واتساب", en: "Ask on WhatsApp" },
  background: { type: "tone", tone: "page" },
  accentColor: null,
  maxWidth: 1240,
  paddingY: 56,
  radius: 20,
};

const FIELDS: FieldOf<RecordConfig>[] = [
  { type: "text", key: "buttonLabel", label: "نص زر الحجز", group: "content" },
  {
    type: "text",
    key: "whatsappLabel",
    label: "نص زر واتساب",
    description: "اتركه فارغًا لإخفائه.",
    group: "content",
  },
  { type: "background", key: "background", label: "الخلفية", group: "style" },
  {
    type: "color",
    key: "accentColor",
    label: "لون هذا القسم",
    description: "يغيّر الأزرار والعلامات داخل القسم فقط.",
    group: "style",
  },
];
export const recordFields = <C extends RecordConfig>(own: FieldOf<C>[]) =>
  [...own, ...FIELDS, ...SIZE_FIELDS] as FieldOf<C>[];

/** The record of the open page. The studio shows the first one where there is none. */
export function useService(data: SiteData): SiteService | null {
  const record = useCurrentRecord();
  const { live } = useSite();
  if (record?.kind === "service") return record.service;
  return live ? null : (data.services[0] ?? null);
}
export function useDoctor(data: SiteData): SiteDoctor | null {
  const record = useCurrentRecord();
  const { live } = useSite();
  if (record?.kind === "doctor") return record.doctor;
  return live ? null : (data.doctors[0] ?? null);
}

const LISTS = {
  service: { href: "/services", label: { ar: "الخدمات", en: "Services" } },
  doctor: { href: "/doctors", label: { ar: "الأطباء", en: "Doctors" } },
};

/** The way back to the whole list. */
export function Crumbs({ kind, className }: { kind: RecordKind; className?: string }) {
  const { locale, live } = useSite();
  const { href, label } = LISTS[kind];
  // A website may have no page that lists them all.
  if (live && !live.pages.includes(href)) return null;
  return (
    <nav aria-label={locale === "ar" ? "مسار الصفحة" : "Breadcrumb"} className={className}>
      <A
        href={href}
        className="inline-flex min-h-11 items-center gap-2 text-muted-foreground hover:text-brand-ink"
      >
        <span className="rotate-180">
          <Forward />
        </span>
        {t(label, locale)}
      </A>
    </nav>
  );
}

/** What someone checks before booking, each with its name. Empty ones are left out. */
export function Facts({ items }: { items: { label: L10n; value: ReactNode }[] }) {
  const { locale } = useSite();
  const shown = items.filter((x) => x.value);
  if (!shown.length) return null;
  return (
    <dl className="border-t border-border">
      {shown.map((x) => (
        <div
          key={x.label.en}
          className="flex items-baseline justify-between gap-6 border-b border-border py-3"
        >
          <dt className="shrink-0 text-muted-foreground">{t(x.label, locale)}</dt>
          <dd className="text-end font-bold text-heading">{x.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A long text as it was typed: an empty line starts a paragraph. */
export function Paragraphs({ text }: { text: string }) {
  return (
    <div className="max-w-[68ch] space-y-4 text-[length:var(--step-1)]">
      {text
        .split(/\n\s*\n/)
        .filter((p) => p.trim())
        .map((p, i) => (
          <p key={i} className="whitespace-pre-line">
            {p.trim()}
          </p>
        ))}
    </div>
  );
}

/** Booking with this record already chosen, and a question that names it. */
export function RecordActions({
  config: c,
  record,
  className,
}: {
  config: RecordConfig;
  record: { doctor: SiteDoctor } | { service: SiteService };
  className?: string;
}) {
  const { locale } = useSite();
  const book = t(c.buttonLabel, locale);
  const ask = t(c.whatsappLabel, locale);
  const isDoctor = "doctor" in record;
  const name = t(isDoctor ? record.doctor.name : record.service.name, locale);
  const message = {
    ar: isDoctor ? `مرحبًا، أريد الحجز مع ${name}.` : `مرحبًا، أريد الاستفسار عن «${name}».`,
    en: isDoctor ? `Hello, I would like to book ${name}.` : `Hello, a question about "${name}".`,
  };
  return (
    <div className={className}>
      {book && (
        <SiteButton
          href={bookLink(isDoctor ? { doctor: record.doctor.id } : { service: record.service.id })}
          radius={c.radius * 0.7}
          size="lg"
        >
          {book}
        </SiteButton>
      )}
      {ask && (
        <SiteButton
          href={whatsappLink(t(message, locale))}
          look={WHATSAPP_ACTION.look}
          radius={c.radius * 0.7}
          size="lg"
        >
          {ask}
        </SiteButton>
      )}
    </div>
  );
}
