"use client";

import { t } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { SiteButton, WORDS, rise, waHref } from "../parts";
import { useSite } from "../site-root";
import {
  HERO_DEFAULTS,
  HeroHeading,
  NextSlot,
  Photo,
  Section,
  heroFields,
  type HeroConfig,
} from "./shared";

type Shape = "rounded" | "arch" | "leaf" | "circle";

interface Config extends HeroConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  image: string | null;
  shape: Shape;
  imageSide: "start" | "end";
  showNextVisit: boolean;
  showWhatsapp: boolean;
}

/** border-radius per shape; the leaf turns with the text direction. */
const shapeRadius = (shape: Shape, radius: number) =>
  ({
    rounded: { borderRadius: radius },
    arch: { borderRadius: `999px 999px ${radius}px ${radius}px` },
    leaf: {
      borderRadius: radius,
      borderStartStartRadius: "42%",
      borderEndEndRadius: "42%",
    },
    circle: { borderRadius: "50%" },
  })[shape];

function SplitHero({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const soonest = data.doctors.find((d) => d.nextSlot);
  return (
    <Section config={c}>
      <div
        className={cn(
          "grid items-center gap-12 lg:gap-20",
          c.image &&
            (c.imageSide === "end" ? "lg:grid-cols-[1.25fr_1fr]" : "lg:grid-cols-[1fr_1.25fr]")
        )}
      >
        <div className="space-y-6">
          <HeroHeading config={c} className="text-[length:var(--step-6)]" />
          <p className="site-rise max-w-lg text-[length:var(--step-1)]" style={rise(1)}>
            {t(c.text, locale)}
          </p>
          <div className="site-rise flex flex-wrap gap-3 pt-2" style={rise(2)}>
            <SiteButton href="#book" look={c.buttonLook} radius={c.radius} size="lg">
              {t(c.buttonLabel, locale)}
            </SiteButton>
            {c.showWhatsapp && data.whatsapp && (
              <SiteButton href={waHref(data.whatsapp)} look="soft" radius={c.radius} size="lg">
                {WORDS.whatsapp[locale]}
              </SiteButton>
            )}
          </div>
        </div>

        {c.image && (
          <div
            className={cn(
              "site-rise relative mx-auto w-full max-w-[460px]",
              c.imageSide === "start" && "lg:-order-1"
            )}
            style={rise(1)}
          >
            <Frame
              view={c.imageView}
              className={cn(
                "overflow-hidden bg-secondary",
                c.shape === "circle" ? "aspect-square" : "aspect-[4/5]"
              )}
              style={shapeRadius(c.shape, c.radius)}
            >
              <Photo src={c.image} position="55% 20%" />
            </Frame>
            {c.showNextVisit && soonest && (
              <div
                className="absolute -bottom-6 bg-surface px-6 py-4 shadow-[0_16px_40px_-16px_rgb(var(--ink)/0.4)] [inset-inline-end:0] lg:[inset-inline-end:-28px]"
                style={{ borderRadius: c.radius }}
              >
                <p className="font-bold text-heading">{t(soonest.name, locale)}</p>
                <NextSlot doctor={soonest} className="text-[length:var(--step-sm)]" />
              </div>
            )}
          </div>
        )}
      </div>
    </Section>
  );
}

export const splitHero = defineDesign<Config>({
  id: "hero-split",
  name: "كلام وصورة بشكل",
  description:
    "الكلام في ناحية وصورة طولية في الأخرى بشكل قوس أو ورقة أو دائرة، وعليها أقرب موعد متاح. مرن ويناسب أغلب العيادات.",
  uses: ["doctors", "contact"],
  Component: SplitHero,
  defaults: {
    ...HERO_DEFAULTS,
    imageView: {},
    background: { type: "tone", tone: "gradient-soft" },
    heading: {
      ar: "ابتسامة ترتاح لها\nقبل أن يراها أحد",
      en: "A smile you feel good\nabout first",
    },
    text: {
      ar: "فحص كامل وصور توضح حالة أسنانك، ثم تختار أنت من أين نبدأ.",
      en: "A full check-up with images of your teeth. Then you choose where to start.",
    },
    image: "/landing/doctor-female.jpg",
    shape: "arch",
    imageSide: "end",
    showNextVisit: true,
    showWhatsapp: true,
  },
  fields: heroFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض الصورة",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
      image: "image",
    },
    { type: "image", key: "image", label: "الصورة", group: "content" },
    {
      type: "boolean",
      key: "showNextVisit",
      label: "بطاقة أقرب موعد على الصورة",
      description: "تظهر فقط عندما يوجد موعد متاح.",
      group: "content",
    },
    { type: "boolean", key: "showWhatsapp", label: "زر واتساب", group: "content" },
    {
      type: "select",
      key: "shape",
      label: "شكل الصورة",
      group: "layout",
      options: [
        { value: "arch", label: "قوس" },
        { value: "leaf", label: "ورقة شجر" },
        { value: "rounded", label: "مستطيل" },
        { value: "circle", label: "دائرة" },
      ],
    },
    {
      type: "select",
      key: "imageSide",
      label: "مكان الصورة",
      group: "layout",
      options: [
        { value: "end", label: "بعد الكلام" },
        { value: "start", label: "قبل الكلام" },
      ],
    },
  ]),
});
