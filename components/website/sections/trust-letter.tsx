"use client";

import { t, type L10n } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { ALIGN_TEXT } from "../align";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { rise } from "../parts";
import { useSite } from "../site-root";
import { Photo, SECTION_DEFAULTS, Section, sectionFields, type SectionConfig } from "./shared";

interface Config extends SectionConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  image: string | null;
  imageSide: "start" | "end";
  signature: L10n;
  role: L10n;
}

function LetterTrust({ config: c }: SectionProps<Config>) {
  const { locale } = useSite();
  const intro = t(c.intro, locale);
  return (
    <Section id="about" config={c}>
      <div
        className={cn(
          "grid items-center gap-10 lg:gap-20",
          c.image &&
            (c.imageSide === "start" ? "lg:grid-cols-[1fr_1.3fr]" : "lg:grid-cols-[1.3fr_1fr]"),
          ALIGN_TEXT[c.align]
        )}
      >
        {c.image && (
          <Frame
            view={c.imageView}
            className={cn(
              "site-rise aspect-[4/3] overflow-hidden lg:aspect-[4/5]",
              c.imageSide === "end" && "lg:order-2"
            )}
            style={{ borderRadius: c.radius }}
          >
            <Photo src={c.image} position="55% 20%" />
          </Frame>
        )}
        <div className="site-rise" style={rise(1)}>
          <h2 className="site-heading whitespace-pre-line text-[length:var(--step-4)] text-heading">
            {t(c.heading, locale)}
          </h2>
          {intro && (
            <p className="mt-6 whitespace-pre-line text-[length:var(--step-1)] leading-loose">
              {intro}
            </p>
          )}
          {t(c.signature, locale) && (
            <p className="mt-8">
              <span className="site-heading block text-[length:var(--step-2)] text-brand-ink">
                {t(c.signature, locale)}
              </span>
              <span className="text-muted-foreground">{t(c.role, locale)}</span>
            </p>
          )}
        </div>
      </div>
    </Section>
  );
}

export const letterTrust = defineDesign<Config>({
  id: "trust-letter",
  name: "رسالة من الطبيب",
  description:
    "كلمة شخصية بتوقيع صاحب العيادة بجوار صورته. اختره مكان قسم «من نحن» المعتاد، خصوصًا للعيادات الصغيرة.",
  Component: LetterTrust,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    heading: {
      ar: "أعالج كما أحب\nأن يُعالَج أهلي",
      en: "I treat people the way\nI want my family treated",
    },
    intro: {
      ar: "بدأت العيادة من غرفة واحدة وقاعدة واحدة: لا نبدأ علاجًا قبل أن تفهمه.\n\nما زلنا نعمل بها اليوم. اسأل كما تشاء، وخذ وقتك، وإن لم تكن بحاجة لعلاج سنقول لك ذلك.",
      en: "The clinic began as one room with one rule: no treatment starts before you understand it.\n\nWe still work that way. Ask anything, take your time, and if you do not need treatment we will tell you.",
    },
    image: "/landing/doctor-male.jpg",
    imageSide: "start",
    signature: { ar: "د. كريم عادل", en: "Dr. Karim Adel" },
    role: { ar: "مؤسس العيادة", en: "Founder" },
  },
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض الصورة",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
      image: "image",
    },
    { type: "text", key: "signature", label: "التوقيع", group: "content" },
    { type: "text", key: "role", label: "الصفة", group: "content" },
    { type: "image", key: "image", label: "الصورة", group: "content" },
    {
      type: "select",
      key: "imageSide",
      label: "مكان الصورة",
      group: "layout",
      options: [
        { value: "start", label: "قبل الكلام" },
        { value: "end", label: "بعد الكلام" },
      ],
    },
  ]).map((f) => (f.key === "intro" ? { ...f, label: "نص الرسالة", description: undefined } : f)),
});
