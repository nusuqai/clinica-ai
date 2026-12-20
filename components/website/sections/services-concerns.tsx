"use client";

import { useState } from "react";
import { t, type Background, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { SiteButton, WORDS, rise, specialtyIcon, useBackground, waHref } from "../parts";
import { useSite } from "../site-root";
import {
  DoctorPhoto,
  NextSlot,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
  RecordName,
} from "./shared";

interface Config extends SectionConfig {
  note: L10n;
  panelBackground: Background;
}

function ConcernsServices({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const panel = useBackground(c.panelBackground);
  const [picked, setPicked] = useState(0);
  const concerns = data.specialties.flatMap((s) =>
    s.concerns.map((text) => ({ text, specialty: s }))
  );
  if (!concerns.length) return null;

  const { specialty } = concerns[Math.min(picked, concerns.length - 1)];
  const Icon = specialtyIcon(specialty.icon);
  const doctors = data.doctors.filter((d) => d.specialtyId === specialty.id);
  const ar = locale === "ar";

  return (
    <Section id="services" config={c}>
      <SectionHead config={c} />
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:gap-14">
        <ul className="site-rise flex flex-wrap content-start gap-2.5" style={rise(1)}>
          {concerns.map((item, i) => (
            <li key={i}>
              <button
                type="button"
                aria-pressed={i === picked}
                onClick={() => setPicked(i)}
                className={cn(
                  "site-heading min-h-12 border px-4 py-2 text-[length:var(--step-0)] transition-colors [transition-duration:var(--motion-fast)] lg:px-6 lg:py-3 lg:text-[length:var(--step-2)]",
                  i === picked
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-heading hover:border-current"
                )}
                style={{ borderRadius: c.radius }}
              >
                {t(item.text, locale)}
              </button>
            </li>
          ))}
        </ul>

        <div
          {...panel}
          aria-live="polite"
          className="site-rise flex flex-col gap-5 p-7 lg:min-h-[380px] lg:p-9"
          style={{ ...panel.style, ...rise(2), borderRadius: c.radius }}
        >
          <div className="flex items-center gap-4">
            <Icon className="size-9 shrink-0 text-brand-ink" strokeWidth={1.5} />
            <div>
              <p className="text-muted-foreground">{ar ? "ابدأ بقسم" : "Start with"}</p>
              <h3 className="site-heading text-[length:var(--step-3)] text-heading">
                {t(specialty.name, locale)}
              </h3>
            </div>
          </div>
          {doctors.length > 0 ? (
            <ul className="space-y-4 border-t border-border pt-5">
              {doctors.slice(0, 3).map((d) => (
                <li key={d.id} className="flex items-center gap-4">
                  <DoctorPhoto doctor={d} className="size-16 shrink-0 rounded-full" />
                  <div>
                    <p className="font-bold text-heading">
                      <RecordName record={d} />
                    </p>
                    <NextSlot doctor={d} className="text-[length:var(--step-sm)]" />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-t border-border pt-5">{t(specialty.description, locale)}</p>
          )}
          <div className="mt-auto flex flex-wrap gap-3 pt-2">
            <SiteButton href="#book" radius={c.radius}>
              {ar ? "احجز في هذا القسم" : "Book in this department"}
            </SiteButton>
            {data.whatsapp && (
              <SiteButton href={waHref(data.whatsapp)} look="outline" radius={c.radius}>
                {WORDS.whatsapp[locale]}
              </SiteButton>
            )}
          </div>
          {t(c.note, locale) && (
            <p className="text-[length:var(--step-sm)] text-muted-foreground">
              {t(c.note, locale)}
            </p>
          )}
        </div>
      </div>
    </Section>
  );
}

export const concernsServices = defineDesign<Config>({
  id: "services-concerns",
  name: "بماذا تشعر؟",
  description:
    "المريض يختار شكواه بكلامه هو، فيظهر القسم والطبيب المناسب وأقرب موعد. اختره لمركز متعدد التخصصات لا يعرف مرضاه أي طبيب يحتاجون.",
  needs: "specialties",
  uses: ["specialties", "doctors"],
  Component: ConcernsServices,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "بماذا تشعر؟", en: "What is bothering you?" },
    intro: {
      ar: "اختر الأقرب لحالتك ونوجهك للطبيب المناسب.",
      en: "Pick the closest one and we will point you to the right doctor.",
    },
    note: {
      ar: "هذا توجيه للقسم المناسب وليس تشخيصًا. في الحالات الطارئة اتصل بالإسعاف ١٢٣.",
      en: "This points you to a department, it is not a diagnosis. In an emergency call 123.",
    },
    panelBackground: { type: "tone", tone: "muted" },
  },
  fields: sectionFields<Config>([
    { type: "text", key: "note", label: "تنبيه أسفل البطاقة", group: "content", multiline: true },
    { type: "background", key: "panelBackground", label: "خلفية البطاقة", group: "style" },
  ]),
});
