"use client";

import { MapPin, MessageCircle, Phone as PhoneIcon } from "lucide-react";
import { useState } from "react";
import { t, type SiteBranch } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { Phone, SiteButton, WORDS, rise } from "../parts";
import { useSite } from "../site-root";
import {
  Photo,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  layout: "picker" | "cards";
  image: string | null;
  showHours: boolean;
}

function BranchesContact({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const [picked, setPicked] = useState(0);
  const at = Math.min(picked, data.branches.length - 1);
  const single = data.branches.length === 1;
  const photographed = data.branches.some((b) => b.imageUrl);
  /** A card gets the shared picture only to stand in line with photographed ones. */
  const cardPhoto = (b: SiteBranch) => b.imageUrl ?? (photographed ? c.image : null);

  const shown = data.branches[at]?.imageUrl ?? c.image;

  const details = (b: SiteBranch) => (
    <div className="space-y-4">
      <p className="flex gap-3">
        <MapPin aria-hidden className="mt-1 size-5 shrink-0 text-brand-ink" />
        {t(b.address, locale)}
      </p>
      {b.phone && (
        <p className="flex gap-3">
          <PhoneIcon aria-hidden className="mt-1 size-5 shrink-0 text-brand-ink" />
          <Phone number={b.phone} className="font-bold text-heading" />
        </p>
      )}
      {c.showHours && b.hours.length > 0 && (
        <dl className="border-t border-border">
          {b.hours.map((h, i) => (
            <div key={i} className="flex justify-between gap-4 border-b border-border py-2.5">
              <dt>{t(h.days, locale)}</dt>
              <dd className="font-bold text-heading">{t(h.time, locale)}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-wrap gap-2 pt-2">
        <SiteButton href={b.mapsUrl} radius={c.radius * 0.7}>
          {WORDS.directions[locale]}
        </SiteButton>
        <SiteButton
          href={`whatsapp:${locale === "ar" ? `مرحبًا، أريد الحجز في فرع ${t(b.name, locale)}.` : `Hello, I would like to book at the ${t(b.name, locale)} branch.`}`}
          look="outline"
          radius={c.radius * 0.7}
        >
          <MessageCircle aria-hidden className="size-5" />
          {WORDS.whatsapp[locale]}
        </SiteButton>
      </div>
    </div>
  );

  return (
    <Section id="branches" config={c}>
      <SectionHead config={c} />
      {c.layout === "cards" || single ? (
        <ul
          className={cn(
            "grid gap-5",
            !single && "md:grid-cols-2 lg:grid-cols-3",
            single && "max-w-xl"
          )}
        >
          {data.branches.map((b, i) => (
            <li
              key={b.id}
              className="site-rise overflow-hidden border border-border bg-surface"
              style={{ ...rise(i), borderRadius: c.radius }}
            >
              {cardPhoto(b) && (
                <div className="aspect-[3/2]">
                  <Photo src={cardPhoto(b)!} alt={b.imageUrl ? t(b.name, locale) : ""} />
                </div>
              )}
              <div className="p-6 lg:p-8">
                <h3 className="site-heading mb-4 text-[length:var(--step-2)] text-heading">
                  {t(b.name, locale)}
                </h3>
                {details(b)}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="site-rise grid gap-6 lg:grid-cols-[1fr_1.7fr]" style={rise(1)}>
          <ul className="flex flex-col gap-2.5">
            {data.branches.map((b, i) => (
              <li key={b.id}>
                <button
                  type="button"
                  aria-pressed={i === at}
                  onClick={() => setPicked(i)}
                  className={cn(
                    "site-heading min-h-16 w-full border px-5 text-start text-[length:var(--step-1)] transition-colors [transition-duration:var(--motion-fast)]",
                    i === at
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-heading hover:bg-secondary"
                  )}
                  style={{ borderRadius: c.radius }}
                >
                  {t(b.name, locale)}
                </button>
              </li>
            ))}
          </ul>
          <div
            className={cn(
              "overflow-hidden border border-border bg-surface",
              shown && "grid md:grid-cols-2"
            )}
            style={{ borderRadius: c.radius * 1.2 }}
          >
            {shown && (
              <div className="relative h-52 md:h-auto">
                <Photo
                  key={shown}
                  src={shown}
                  alt={data.branches[at].imageUrl ? t(data.branches[at].name, locale) : ""}
                  className="site-fade absolute inset-0"
                />
              </div>
            )}
            <div key={at} aria-live="polite" className="site-fade p-6 lg:p-9">
              <h3 className="site-heading mb-4 text-[length:var(--step-3)] text-heading">
                {t(data.branches[at].name, locale)}
              </h3>
              {details(data.branches[at])}
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

export const branchesContact = defineDesign<Config>({
  id: "contact-branches",
  name: "الفروع والمواعيد",
  description:
    "عنوان كل فرع وهاتفه ومواعيده وزر للخريطة وواتساب يذكر اسم الفرع. القسم الأساسي في صفحة التواصل.",
  needs: "branches",
  uses: ["branches"],
  Component: BranchesContact,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "أقرب فرع إليك", en: "Your nearest branch" },
    layout: "picker",
    image: "/landing/hero-suite.jpg",
    showHours: true,
  },
  variants: [
    { id: "picker", name: "اختر الفرع", config: {} },
    {
      id: "cards",
      name: "بطاقة لكل فرع",
      config: { layout: "cards", background: { type: "tone", tone: "muted" } },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الشكل",
      group: "layout",
      options: [
        { value: "picker", label: "اختر الفرع" },
        { value: "cards", label: "بطاقة لكل فرع" },
      ],
    },
    {
      type: "image",
      key: "image",
      label: "صورة الفرع الذي ليس له صورة",
      description: "صورة كل فرع من شاشة محتوى العيادة.",
      group: "content",
    },
    { type: "boolean", key: "showHours", label: "مواعيد العمل", group: "content" },
  ]),
});
