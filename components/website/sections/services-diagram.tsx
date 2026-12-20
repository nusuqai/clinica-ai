"use client";

import { useState } from "react";
import type { DiagramKind, DiagramPoint } from "@/lib/website/fields";
import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { Diagram } from "../diagrams";
import { SiteButton, rise } from "../parts";
import { useSite } from "../site-root";
import { soonestDoctor } from "./assess-quiz";
import {
  NextSlot,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  priceText,
  sectionFields,
  type SectionConfig,
  RecordName,
} from "./shared";

interface Config extends SectionConfig {
  diagram: DiagramKind;
  bodyPoints: DiagramPoint[];
  facePoints: DiagramPoint[];
  teethPoints: DiagramPoint[];
  markers: "labels" | "dots";
  showPrice: boolean;
  flip: boolean;
  buttonLabel: L10n;
}

function DiagramServices({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const all = { body: c.bodyPoints, face: c.facePoints, teeth: c.teethPoints }[c.diagram];
  // A point whose services were all removed has nothing to say.
  const points = all.filter((p) =>
    p.serviceIds.some((id) => data.services.some((s) => s.id === id))
  );
  const [picked, setPicked] = useState(0);
  if (!points.length) return null;
  const at = Math.min(picked, points.length - 1);
  const point = points[at];
  const services = data.services.filter((s) => point.serviceIds.includes(s.id));
  const doctor = services[0] && soonestDoctor(data, services[0].specialtyId);
  const teeth = c.diagram === "teeth";

  return (
    <Section id="services" config={c}>
      <SectionHead config={c} />
      <div
        className={cn(
          "grid items-center gap-10 lg:gap-16",
          teeth ? "lg:grid-cols-[1fr_1.1fr]" : "lg:grid-cols-2"
        )}
      >
        <div
          className={cn(
            "site-rise relative mx-auto w-full",
            { body: "max-w-[300px]", face: "max-w-[400px]", teeth: "max-w-[440px]" }[c.diagram],
            c.flip && "lg:order-2"
          )}
        >
          <Diagram
            kind={c.diagram}
            points={points}
            active={at}
            onTooth={(tooth) => {
              const owner = points.findIndex((p) => p.teeth.includes(tooth));
              if (owner >= 0) setPicked(owner);
            }}
          />
          {/* Left and not "start": a drawing does not mirror with the language. */}
          {!teeth &&
            points.map((p, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === at}
                aria-label={t(p.label, locale)}
                onClick={() => setPicked(i)}
                className="group absolute flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
              >
                <span
                  className={cn(
                    "flex items-center justify-center rounded-full border-2 border-primary shadow-md transition-[width,height,background-color] [transition-duration:var(--motion-fast)]",
                    i === at ? "size-7 bg-primary" : "size-5 bg-surface group-hover:size-6"
                  )}
                />
                {c.markers === "labels" && (
                  <span
                    className={cn(
                      "pointer-events-none absolute hidden whitespace-nowrap px-2.5 py-0.5 text-[length:var(--step-sm)] shadow-sm sm:block",
                      p.x < 50 ? "right-[calc(100%-4px)]" : "left-[calc(100%-4px)]",
                      i === at
                        ? "bg-primary font-bold text-primary-foreground"
                        : "bg-surface text-heading"
                    )}
                    style={{ borderRadius: c.radius / 2 }}
                  >
                    {t(p.label, locale)}
                  </span>
                )}
              </button>
            ))}
        </div>

        <div>
          {/* The same areas as words: easier on a phone, and for keyboards. */}
          <div className="site-rise mb-6 flex flex-wrap gap-2" style={rise(1)}>
            {points.map((p, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === at}
                onClick={() => setPicked(i)}
                className={cn(
                  "min-h-11 border px-4 transition-colors [transition-duration:var(--motion-fast)]",
                  i === at
                    ? "border-primary bg-primary font-bold text-primary-foreground"
                    : "border-border bg-surface hover:bg-secondary"
                )}
                style={{ borderRadius: c.radius * 0.75 }}
              >
                {t(p.label, locale)}
              </button>
            ))}
          </div>
          <div
            key={at}
            aria-live="polite"
            className="site-fade border border-border bg-surface p-6 md:p-8"
            style={{ borderRadius: c.radius * 1.3 }}
          >
            <h3 className="site-heading text-[length:var(--step-3)] text-heading">
              {t(point.label, locale)}
            </h3>
            <ul className="mt-4 border-t border-border">
              {services.map((s) => (
                <li key={s.id} className="border-b border-border py-4">
                  <p className="flex items-baseline justify-between gap-4 font-bold text-heading">
                    <RecordName record={s} />
                    {c.showPrice && (
                      <span className="shrink-0 text-brand-ink">{priceText(s.price, locale)}</span>
                    )}
                  </p>
                  <p>{t(s.description, locale)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              {doctor && (
                <div className="leading-snug">
                  <p className="font-bold text-heading">
                    <RecordName record={doctor} />
                  </p>
                  <NextSlot doctor={doctor} className="text-[length:var(--step-sm)]" />
                </div>
              )}
              <SiteButton href="#book" radius={c.radius * 0.75}>
                {t(c.buttonLabel, locale) || (ar ? "احجز" : "Book")}
              </SiteButton>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}

const point = (
  ar: string,
  en: string,
  x: number,
  y: number,
  serviceIds: string[],
  teeth: number[] = []
): DiagramPoint => ({ label: { ar, en }, x, y, teeth, serviceIds });

export const diagramServices = defineDesign<Config>({
  id: "services-diagram",
  name: "خدمات على رسم",
  description:
    "خريطة أسنان أو جسم أو وجه. المريض يضغط على المكان فيرى خدماته وطبيبه وأقرب موعد. ضع النقاط بنفسك من الإعدادات.",
  needs: "services",
  uses: ["services"],
  Component: DiagramServices,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "اضغط على السن", en: "Tap a tooth" },
    intro: { ar: "واعرف العلاج المناسب لمكانه.", en: "and see the treatments for that spot." },
    diagram: "teeth",
    markers: "labels",
    showPrice: true,
    flip: false,
    buttonLabel: { ar: "احجز كشفًا", en: "Book a visit" },
    teethPoints: [
      point(
        "الأسنان الأمامية",
        "Front teeth",
        50,
        10,
        ["whitening", "scaling"],
        [13, 12, 11, 21, 22, 23, 43, 42, 41, 31, 32, 33]
      ),
      point(
        "الضواحك",
        "Premolars",
        50,
        50,
        ["implant", "scaling"],
        [15, 14, 24, 25, 45, 44, 34, 35]
      ),
      point(
        "الضروس",
        "Molars",
        50,
        80,
        ["implant"],
        [18, 17, 16, 26, 27, 28, 48, 47, 46, 36, 37, 38]
      ),
    ],
    facePoints: [
      point("الجبهة", "Forehead", 50, 27, ["derma-visit", "peel"]),
      point("الخدود", "Cheeks", 30, 58, ["peel"]),
      point("الذقن والشعر الزائد", "Chin and hair", 50, 82, ["laser"]),
      point("الأسنان", "Teeth", 57, 69, ["whitening"]),
    ],
    bodyPoints: [
      point("الوجه والبشرة", "Face and skin", 50, 9, ["derma-visit", "peel"]),
      point("الذراعان", "Arms", 22, 44, ["laser"]),
      point("الركبة", "Knee", 60, 74, ["knee"]),
      point("الساقان", "Legs", 40, 87, ["laser"]),
    ],
  },
  variants: [
    { id: "teeth", name: "خريطة الأسنان", config: {} },
    {
      id: "face",
      name: "الوجه",
      config: {
        diagram: "face",
        heading: { ar: "أين تريد أن نبدأ؟", en: "Where shall we start?" },
        intro: { ar: "اضغط على المنطقة لترى علاجاتها.", en: "Tap an area to see its treatments." },
        background: { type: "tone", tone: "gradient-soft" },
      },
    },
    {
      id: "body",
      name: "الجسم",
      config: {
        diagram: "body",
        flip: true,
        heading: { ar: "أين يؤلمك؟", en: "Where does it hurt?" },
        intro: { ar: "اضغط على المكان ونوصلك بالطبيب.", en: "Tap the spot and meet the doctor." },
        background: { type: "tone", tone: "surface" },
      },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "select",
      key: "diagram",
      shape: true,
      label: "الرسم",
      group: "content",
      options: [
        { value: "teeth", label: "خريطة الأسنان" },
        { value: "face", label: "الوجه" },
        { value: "body", label: "الجسم" },
      ],
    },
    ...(["teeth", "face", "body"] as const).map((diagram) => ({
      type: "points" as const,
      key: `${diagram}Points` as const,
      diagram,
      label: "المناطق وخدماتها",
      description:
        diagram === "teeth"
          ? "اختر منطقة ثم اضغط على الأسنان التابعة لها."
          : "اختر منطقة ثم اضغط على مكانها في الرسم.",
      group: "content" as const,
      when: { key: "diagram", in: [diagram] },
    })),
    { type: "text", key: "buttonLabel", label: "نص الزر", group: "content" },
    { type: "boolean", key: "showPrice", label: "السعر بجوار الخدمة", group: "content" },
    {
      type: "select",
      key: "markers",
      label: "شكل النقاط",
      group: "style",
      options: [
        { value: "labels", label: "نقطة واسم" },
        { value: "dots", label: "نقطة فقط" },
      ],
      when: { key: "diagram", in: ["face", "body"] },
    },
    { type: "boolean", key: "flip", label: "اعكس مكان الرسم", group: "layout" },
  ]),
});
