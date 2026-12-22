"use client";

import { t, type Background, type L10n } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { ALIGN_COLUMN, ALIGN_ROW } from "../align";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { Phone, SiteButton, WORDS, useBackground, waHref } from "../parts";
import { useSite } from "../site-root";
import { Photo, SECTION_DEFAULTS, Section, sectionFields, type SectionConfig } from "./shared";

interface Config extends SectionConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  buttonLabel: L10n;
  showWhatsapp: boolean;
  showPhone: boolean;
  image: string | null;
  panelBackground: Background;
}

function CtaHelp({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const panel = useBackground(c.panelBackground);
  const intro = t(c.intro, locale);
  return (
    <Section config={c}>
      <div
        {...panel}
        className={cn("site-rise grid overflow-hidden", c.image && "lg:grid-cols-[1.4fr_1fr]")}
        style={{ ...panel.style, borderRadius: c.radius }}
      >
        <div
          className={cn("flex flex-col gap-4 px-6 py-12 md:px-12 lg:py-16", ALIGN_COLUMN[c.align])}
        >
          <h2 className="site-heading max-w-2xl text-[length:var(--step-4)] text-heading">
            {t(c.heading, locale)}
          </h2>
          {intro && <p className="max-w-xl text-[length:var(--step-1)]">{intro}</p>}
          <div
            className={cn("mt-4 flex flex-wrap items-center gap-x-5 gap-y-4", ALIGN_ROW[c.align])}
          >
            <SiteButton href="#book" radius={c.radius * 0.6} size="lg">
              {t(c.buttonLabel, locale)}
            </SiteButton>
            {c.showWhatsapp && data.whatsapp && (
              <SiteButton
                href={waHref(data.whatsapp)}
                look="outline"
                radius={c.radius * 0.6}
                size="lg"
              >
                {WORDS.whatsapp[locale]}
              </SiteButton>
            )}
            {c.showPhone && data.phone && (
              <Phone number={data.phone} className="text-[length:var(--step-1)] font-bold" />
            )}
          </div>
        </div>
        {c.image && (
          <Frame view={c.imageView} className="relative min-h-[220px]">
            <Photo src={c.image} className="absolute inset-0" />
          </Frame>
        )}
      </div>
    </Section>
  );
}

export const ctaHelp = defineDesign<Config>({
  id: "help-cta",
  name: "بطاقة حجز",
  description:
    "بطاقة عريضة بجملة واحدة وزر حجز، توضع في منتصف الصفحة. لا تستخدمها مع فوتر «دعوة للحجز» في آخر الصفحة.",
  uses: ["contact"],
  Component: CtaHelp,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    heading: { ar: "لست متأكدًا أي طبيب تحتاج؟", en: "Not sure which doctor you need?" },
    intro: {
      ar: "اكتب لنا شكواك على واتساب، ونرد عليك بالطبيب المناسب وموعده.",
      en: "Tell us what you feel on WhatsApp and we will reply with the right doctor and time.",
    },
    buttonLabel: { ar: "احجز موعدك", en: "Book a visit" },
    showWhatsapp: true,
    showPhone: false,
    image: null,
    panelBackground: { type: "tone", tone: "gradient-brand" },
    paddingY: 64,
    radius: 24,
  },
  variants: [
    { id: "panel", name: "بطاقة ملونة", config: {} },
    { id: "photo", name: "بطاقة بصورة", config: { image: "/landing/hero-suite.jpg" } },
    {
      id: "quiet",
      name: "هادئة في المنتصف",
      config: {
        align: "center",
        panelBackground: { type: "tone", tone: "muted" },
        showPhone: true,
      },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض الصورة",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
      image: "image",
    },
    { type: "text", key: "buttonLabel", label: "نص زر الحجز", group: "content" },
    { type: "boolean", key: "showWhatsapp", label: "زر واتساب", group: "content" },
    { type: "boolean", key: "showPhone", label: "رقم الهاتف", group: "content" },
    { type: "image", key: "image", label: "صورة بجوار الكلام", group: "content" },
    { type: "background", key: "panelBackground", label: "خلفية البطاقة", group: "style" },
  ]),
});
