"use client";

import { t } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { Container, Phone, SiteButton, rise, useBackground, useInView } from "../parts";
import { useSite } from "../site-root";
import { HERO_DEFAULTS, HeroHeading, Photo, heroFields, type HeroConfig } from "./shared";

interface Config extends HeroConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  image: string | null;
  textPosition: "start" | "center";
  showPhone: boolean;
  height: number;
  shade: number;
}

function PhotoHero({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const band = useBackground(c.background);
  const view = useInView<HTMLElement>();
  const centered = c.textPosition === "center";
  return (
    <section
      {...band}
      {...view}
      className="relative isolate flex items-end overflow-hidden"
      style={{ ...band.style, minHeight: `min(${c.height}px, 170vw)` }}
    >
      {c.image && (
        <Frame view={c.imageView} sizing={false} className="absolute inset-0 -z-10">
          <Photo src={c.image} />
          {/* Two layers of the band's own colour: an even veil, and a solid foot under the text. */}
          <div className="absolute inset-0 bg-background" style={{ opacity: c.shade / 100 }} />
          <div className="absolute inset-x-0 bottom-0 h-4/5 bg-gradient-to-t from-background via-background/75 to-transparent" />
        </Frame>
      )}
      <Container maxWidth={c.maxWidth}>
        <div
          className={cn("flex flex-col gap-6", centered && "items-center text-center")}
          style={{ paddingBlock: `min(${c.paddingY}px, 16vw)` }}
        >
          <HeroHeading config={c} className="max-w-4xl text-[length:var(--step-6)]" />
          <p className="site-rise max-w-xl text-[length:var(--step-1)]" style={rise(1)}>
            {t(c.text, locale)}
          </p>
          <div className="site-rise flex flex-wrap items-center gap-x-7 gap-y-4" style={rise(2)}>
            <SiteButton href="#book" look={c.buttonLook} radius={c.radius} size="lg">
              {t(c.buttonLabel, locale)}
            </SiteButton>
            {c.showPhone && data.phone && (
              <Phone number={data.phone} className="text-[length:var(--step-1)] font-bold" />
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}

export const photoHero = defineDesign<Config>({
  id: "hero-photo",
  name: "صورة بعرض الشاشة",
  description:
    "صورة المكان تملأ الشاشة والكلام في أسفلها. اختره عندما تكون لدى العيادة صورة قوية، ومعه هيدر الكبسولة العائمة.",
  uses: ["contact"],
  Component: PhotoHero,
  defaults: {
    ...HERO_DEFAULTS,
    imageView: {},
    background: { type: "tone", tone: "gradient-deep" },
    heading: { ar: "مكان هادئ\nيأخذ وقته معك", en: "A calm place\nthat takes its time with you" },
    text: {
      ar: "كشف بلا استعجال، وخطة علاج مكتوبة بسعرها قبل أن نبدأ.",
      en: "Unhurried visits, and a written plan with its price before we start.",
    },
    image: "/landing/hero-suite.jpg",
    textPosition: "start",
    showPhone: true,
    height: 760,
    shade: 20,
    paddingY: 80,
    radius: 14,
  },
  fields: heroFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض صورة الخلفية",
      description: "ملاءمة الصورة ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
      sizing: false,
      image: "image",
    },
    { type: "image", key: "image", label: "الصورة", group: "content" },
    { type: "boolean", key: "showPhone", label: "رقم الهاتف بجوار الزر", group: "content" },
    {
      type: "select",
      key: "textPosition",
      label: "مكان الكلام",
      group: "layout",
      options: [
        { value: "start", label: "مع بداية السطر" },
        { value: "center", label: "في المنتصف" },
      ],
    },
    {
      type: "number",
      key: "shade",
      label: "تعتيم الصورة",
      description: "زده إذا كانت الصورة فاتحة والكلام غير واضح.",
      group: "style",
      min: 0,
      max: 90,
      step: 5,
      unit: "%",
    },
    {
      type: "number",
      key: "height",
      label: "ارتفاع القسم",
      group: "layout",
      min: 420,
      max: 1000,
      step: 10,
      unit: "px",
      advanced: true,
    },
  ]),
});
