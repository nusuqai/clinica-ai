"use client";

import { Check } from "lucide-react";
import type { ListItem } from "@/lib/website/fields";
import { t } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { rise } from "../parts";
import { useSite } from "../site-root";
import { PARTS_DEFAULTS, Parts, StatRow, partsFields, type PartsConfig } from "./kit";
import { Photo, Section } from "./shared";

interface Config extends PartsConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  image: string | null;
  secondImage: string | null;
  frame: "arch" | "circle" | "plain";
  credentials: ListItem[];
  flip: boolean;
}

function ProfileAbout({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const shape = {
    arch: `999px 999px ${c.radius}px ${c.radius}px`,
    circle: "999px",
    plain: `${c.radius}px`,
  }[c.frame];
  // The numbers close the section, after the credentials.
  const parts = c.parts.filter((p) => p !== "stats" && p !== "actions");
  const has = (part: string) => c.parts.includes(part);
  return (
    <Section id="about" config={c}>
      <div
        className={cn("grid items-center gap-12 lg:gap-20", c.image && "lg:grid-cols-[1fr_1.3fr]")}
      >
        {c.image && (
          <div
            className={cn(
              "site-rise relative mx-auto w-full max-w-[440px]",
              c.flip && "lg:order-2"
            )}
          >
            {c.frame !== "plain" && (
              <div
                aria-hidden
                data-tone="gradient-brand"
                className={cn(
                  "absolute inset-x-0 bottom-0",
                  c.frame === "arch" ? "top-12" : "top-0"
                )}
                style={{ borderRadius: shape }}
              />
            )}
            <Frame
              view={c.imageView}
              className={cn(
                "relative overflow-hidden",
                c.frame === "circle" ? "aspect-square" : "aspect-[4/5]",
                c.frame !== "plain" && "mx-4 mb-4 mt-4"
              )}
              style={{ borderRadius: shape }}
            >
              <Photo src={c.image} position="50% 12%" />
            </Frame>
            {c.secondImage && (
              <div
                className="absolute -bottom-6 end-0 size-32 overflow-hidden border-4 border-background shadow-lg md:-end-8 md:size-40"
                style={{ borderRadius: c.radius }}
              >
                <Photo src={c.secondImage} />
              </div>
            )}
          </div>
        )}
        <Parts config={{ ...c, parts }} data={data} level="h2">
          {c.credentials.length > 0 && (
            <ul className="site-rise border-t border-border" style={rise(3)}>
              {c.credentials.map((x, i) => (
                <li key={i} className="flex items-start gap-3 border-b border-border py-3">
                  <Check aria-hidden className="mt-1 size-5 shrink-0 text-brand-ink" />
                  {t(x.label, locale)}
                </li>
              ))}
            </ul>
          )}
          {has("stats") && c.stats.length > 0 && (
            <div className="site-rise" style={rise(4)}>
              <StatRow items={c.stats} />
            </div>
          )}
          {has("actions") && <Parts config={{ ...c, parts: ["actions"] }} data={data} level="h2" />}
        </Parts>
      </div>
    </Section>
  );
}

export const profileAbout = defineDesign<Config>({
  id: "about-profile",
  name: "من نحن",
  description: "صورة داخل إطار، ونبذة، وقائمة شهادات، وأرقام. لطبيب واحد أو لقصة العيادة.",
  Component: ProfileAbout,
  defaults: {
    ...PARTS_DEFAULTS,
    imageView: {},
    parts: ["badge", "heading", "text", "stats", "actions"],
    headingSize: "medium",
    paddingY: 96,
    background: { type: "tone", tone: "surface" },
    badge: { ar: "عن الطبيب", en: "About the doctor" },
    heading: { ar: "د. كريم عادل", en: "Dr. Karim Adel" },
    text: {
      ar: "يكشف بنفسه ويتابع بنفسه، ولا يبدأ علاجًا قبل أن تفهم بدائله.",
      en: "He examines and follows up himself, and starts nothing before you know the alternatives.",
    },
    image: "/landing/doctor-male.jpg",
    secondImage: null,
    frame: "arch",
    flip: false,
    credentials: [
      { label: { ar: "استشاري زراعة الأسنان", en: "Consultant in dental implants" } },
      { label: { ar: "دكتوراه جراحة الفم والأسنان", en: "PhD in oral surgery" } },
      {
        label: { ar: "عضو الجمعية المصرية لطب الأسنان", en: "Member, Egyptian Dental Association" },
      },
    ],
    actions: [
      {
        label: { ar: "اعرف أكثر عن الطبيب", en: "More about the doctor" },
        href: "/doctors",
        look: "outline",
      },
    ],
  },
  variants: [
    { id: "doctor", name: "الطبيب وشهاداته", config: {} },
    {
      id: "clinic",
      name: "قصة العيادة",
      config: {
        frame: "plain",
        flip: true,
        image: "/landing/hero-suite.jpg",
        secondImage: "/landing/doctor-female.jpg",
        badge: { ar: "قصتنا", en: "Our story" },
        heading: { ar: "بدأنا بغرفة كشف واحدة", en: "We started with one room" },
        text: {
          ar: "كبرنا لأن مرضانا عادوا ومعهم أهلهم. اليوم ثلاثة فروع بنفس الطريقة: كشف هادئ وسعر مكتوب.",
          en: "We grew because patients came back with their families. Today we are three branches, run the same way: an unhurried visit and a written price.",
        },
        credentials: [],
        actions: [
          {
            label: { ar: "تعرف على الأطباء", en: "Meet the doctors" },
            href: "/doctors",
            look: "outline",
          },
        ],
      },
    },
    {
      id: "minimal",
      name: "دائرة على خلفية ملونة",
      config: {
        frame: "circle",
        background: { type: "tone", tone: "gradient-soft" },
        parts: ["heading", "text", "actions"],
        credentials: [],
      },
    },
  ],
  fields: partsFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض الصورة",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
      image: "image",
    },
    {
      type: "items",
      key: "credentials",
      label: "الشهادات والعضويات",
      group: "content",
      max: 8,
      itemFields: [{ key: "label", label: "النص" }],
    },
    { type: "image", key: "image", label: "الصورة", group: "content" },
    { type: "image", key: "secondImage", label: "صورة صغيرة", group: "content" },
    {
      type: "select",
      key: "frame",
      label: "إطار الصورة",
      group: "layout",
      options: [
        { value: "arch", label: "قوس" },
        { value: "circle", label: "دائرة" },
        { value: "plain", label: "مستطيل" },
      ],
    },
    { type: "boolean", key: "flip", label: "اعكس مكان الصورة", group: "layout" },
  ]),
});
