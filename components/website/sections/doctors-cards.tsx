"use client";

import type { CSSProperties } from "react";
import { t } from "@/lib/website/types";
import { defineComponent, type SectionProps } from "../define";
import { BUTTON_LOOKS, SiteButton, rise, type ButtonLook } from "../parts";
import { useSite } from "../site-root";
import {
  DoctorPhoto,
  NextSlot,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  columns: number;
  showExpertise: boolean;
  showNextVisit: boolean;
  buttonLook: ButtonLook;
}

function CardsDoctors({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  return (
    <Section id="doctors" config={c}>
      <SectionHead config={c} />
      <ul
        className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
        style={{ "--cols": c.columns } as CSSProperties}
      >
        {data.doctors.map((d, i) => (
          <li
            key={d.id}
            className="site-rise grid grid-cols-[38%_1fr] gap-x-5 sm:flex sm:flex-col"
            style={rise(i)}
          >
            <DoctorPhoto
              doctor={d}
              className="aspect-[4/5] self-start sm:self-auto"
              style={{ borderRadius: c.radius }}
            />
            {/* Beside the photo on phones, so four doctors are not four screens. */}
            <div className="flex flex-col sm:mt-5 sm:flex-1">
              <h3 className="site-heading text-[length:var(--step-2)] text-heading">
                {t(d.name, locale)}
              </h3>
              <p className="text-brand-ink">{t(d.title, locale)}</p>
              {c.showExpertise && (
                <p className="mt-2 text-muted-foreground">{t(d.expertise, locale)}</p>
              )}
              <div className={"mt-auto space-y-3 pt-4"}>
                {c.showNextVisit && <NextSlot doctor={d} />}
                <SiteButton
                  href="#book"
                  look={c.buttonLook}
                  radius={c.radius * 0.7}
                  className="w-full"
                >
                  {locale === "ar" ? "احجز مع الطبيب" : "Book this doctor"}
                </SiteButton>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export const cardsDoctors = defineComponent<Config>({
  id: "doctors-cards",
  category: "doctors",
  name: "صور الأطباء",
  description:
    "صورة كبيرة لكل طبيب وتحتها تخصصه وأقرب موعد وزر حجزه. اختره عندما تتوفر صور جيدة للأطباء.",
  needs: "doctors",
  Component: CardsDoctors,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "أطباؤنا", en: "Our doctors" },
    intro: {
      ar: "اختر طبيبك واحجز معه مباشرة.",
      en: "Choose your doctor and book with them directly.",
    },
    columns: 4,
    showExpertise: true,
    showNextVisit: true,
    buttonLook: "soft",
  },
  fields: sectionFields<Config>([
    { type: "boolean", key: "showExpertise", label: "مجالات الخبرة", group: "content" },
    { type: "boolean", key: "showNextVisit", label: "أقرب موعد", group: "content" },
    {
      type: "number",
      key: "columns",
      label: "عدد الأطباء في الصف",
      description: "على الكمبيوتر.",
      group: "layout",
      min: 2,
      max: 5,
    },
    {
      type: "select",
      key: "buttonLook",
      label: "شكل زر الحجز",
      group: "style",
      options: BUTTON_LOOKS,
    },
  ]),
});
