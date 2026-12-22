"use client";

import { ExternalLink } from "lucide-react";
import { useState } from "react";
import type { ActionItem } from "@/lib/website/fields";
import { resolveHref } from "@/lib/website/links";
import { t, type L10n } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { ALIGN_ROW } from "../align";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { Slider } from "../carousel";
import { Deck } from "../deck";
import { Lightbox } from "../motion";
import { rise } from "../parts";
import { VideoPlayer, VideoStill } from "../video";
import { useSite, A } from "../site-root";
import { Actions, PlayMark } from "./kit";
import {
  Photo,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Reel {
  cover: string | null;
  video: string | null;
  link: string | null;
  title: L10n;
}

interface Config extends SectionConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  items: Reel[];
  layout: "fan" | "slider" | "deck" | "center" | "row";
  actions: ActionItem[];
}

/** Tilt and drop of each card, spread evenly around the middle one. */
const fanStyle = (i: number, n: number) => {
  const from = i - (n - 1) / 2;
  return {
    transform: `rotate(${from * 6}deg) translateY(${Math.abs(from) * 14}px)`,
    zIndex: 10 - Math.abs(from),
  };
};

function Reels({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const [open, setOpen] = useState<Reel | null>(null);
  const items = c.items.filter((r) => r.cover || r.video);
  if (!items.length) return null;

  const card = (r: Reel, i: number) => {
    const title = t(r.title, locale);
    // The title on the cover stays whole however small the frame is set.
    const floor = title ? 180 : undefined;
    const face = (
      <>
        {r.cover ? (
          <Photo src={r.cover} position="50% 25%" className="absolute inset-0" />
        ) : (
          <VideoStill src={r.video!} />
        )}
        <PlayMark />
        {title && (
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgb(0_0_0/0.8)] to-transparent p-4 pt-14 text-start font-bold leading-snug text-[rgb(255_255_255)]">
            {title}
          </span>
        )}
      </>
    );
    const cls =
      "group relative block aspect-[9/16] w-full overflow-hidden bg-secondary shadow-lg transition-transform [transition-duration:var(--motion-fast)] hover:-translate-y-1.5";
    const style = { borderRadius: c.radius };
    // A video we hold plays here; otherwise the card opens the original post.
    if (r.video)
      return (
        <Frame
          as="button"
          view={c.imageView}
          floor={floor}
          key={i}
          type="button"
          onClick={() => setOpen(r)}
          aria-label={`${ar ? "تشغيل" : "Play"}: ${title}`}
          className={cls}
          style={style}
        >
          {face}
        </Frame>
      );
    const href = r.link ? resolveHref(r.link, data) : null;
    return href ? (
      <Frame
        as={A}
        view={c.imageView}
        floor={floor}
        key={i}
        href={href}
        aria-label={`${ar ? "شاهد على إنستجرام" : "Watch on Instagram"}: ${title}`}
        className={cls}
        style={style}
      >
        {face}
        <ExternalLink
          aria-hidden
          className="absolute end-3 top-3 size-5 text-[rgb(255_255_255)] drop-shadow"
        />
      </Frame>
    ) : null;
  };

  const heading = t(c.heading, locale);
  const fanned = items.slice(0, 5);
  return (
    <Section id="reels" config={c}>
      {c.layout === "fan" ? (
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_1.9fr]">
          <div>
            <SectionHead config={c} stacked className="mb-7 md:mb-7" />
            <Actions items={c.actions} radius={c.radius} className={ALIGN_ROW[c.align]} />
          </div>
          <div className="site-rise hidden justify-center py-8 md:flex" style={rise(1)}>
            {fanned.map((r, i) => (
              <div
                key={i}
                className="-mx-1.5 w-[26%] transition-[transform] [transition-duration:var(--motion-fast)] focus-within:!z-20 hover:!z-20"
                style={fanStyle(ar ? fanned.length - 1 - i : i, fanned.length)}
              >
                {card(r, i)}
              </div>
            ))}
          </div>
          {/* A fan of tiny cards is unreadable on a phone: there it is a row to swipe. */}
          <Slider label={heading} itemWidth="min(58vw, 240px)" gap={14} className="md:hidden">
            {items.map(card)}
          </Slider>
        </div>
      ) : (
        <>
          <SectionHead
            config={c}
            action={<Actions items={c.actions} radius={c.radius} className="shrink-0" />}
          />
          {c.layout === "row" ? (
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {items.map((r, i) => (
                <li key={i} className="site-rise" style={rise(i)}>
                  {card(r, i)}
                </li>
              ))}
            </ul>
          ) : c.layout === "deck" ? (
            <Deck label={heading} width={300} radius={c.radius}>
              {items.map(card)}
            </Deck>
          ) : (
            <Slider
              label={heading}
              itemWidth={c.layout === "center" ? "min(66vw, 300px)" : "min(62vw, 270px)"}
              focusCenter={c.layout === "center"}
            >
              {items.map(card)}
            </Slider>
          )}
        </>
      )}
      <Lightbox
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open ? t(open.title, locale) : ""}
      >
        {open?.video && (
          <VideoPlayer src={open.video} title={t(open.title, locale)} radius={c.radius} />
        )}
      </Lightbox>
    </Section>
  );
}

const reel = (cover: string, video: boolean, ar: string, en: string): Reel => ({
  cover,
  video: video ? "/website-samples/reel.mp4" : null,
  link: video ? null : "https://instagram.com",
  title: { ar, en },
});

export const reelsMedia = defineDesign<Config>({
  id: "media-reels",
  name: "فيديوهات قصيرة",
  description:
    "ريلز العيادة بشكل كروت مفرودة أو سلايدر. الفيديو المرفوع يعمل داخل الموقع، والرابط يفتح المنشور الأصلي.",
  Component: Reels,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    heading: { ar: "يوم في العيادة", en: "A day at the clinic" },
    intro: {
      ar: "نصائح الأطباء وما يحدث خلف الأبواب، في أقل من دقيقة.",
      en: "Doctors' tips and behind the scenes, in under a minute.",
    },
    background: { type: "tone", tone: "muted" },
    layout: "fan",
    actions: [
      {
        label: { ar: "تابعنا على إنستجرام", en: "Follow on Instagram" },
        href: "https://instagram.com",
        look: "solid",
      },
    ],
    items: [
      reel("/landing/doctor-female.jpg", true, "متى تبدأ جلسات الليزر؟", "When to start laser?"),
      reel("/landing/summary-bg.jpg", true, "روتين البشرة بعد التقشير", "Skin care after a peel"),
      reel("/landing/doctor-male.jpg", false, "هل الزراعة مؤلمة؟", "Does an implant hurt?"),
      reel("/landing/hero-suite.jpg", true, "جولة في الفرع الجديد", "Tour of the new branch"),
    ],
  },
  variants: [
    { id: "fan", name: "كروت مفرودة", config: {} },
    {
      id: "center",
      name: "الأوسط أكبر",
      config: {
        layout: "center",
        align: "center",
        background: { type: "tone", tone: "gradient-deep" },
      },
    },
    {
      id: "slider",
      name: "سلايدر",
      config: { layout: "slider", background: { type: "tone", tone: "page" } },
    },
    {
      id: "deck",
      name: "كروت متراكبة",
      config: { layout: "deck", background: { type: "tone", tone: "page" } },
    },
    {
      id: "row",
      name: "صف ثابت",
      config: { layout: "row", background: { type: "tone", tone: "surface" } },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض أغلفة الفيديوهات",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
    },
    {
      type: "items",
      key: "items",
      label: "الفيديوهات",
      description: "ارفع فيديو، أو ضع رابط المنشور مع صورة غلاف.",
      group: "content",
      max: 12,
      itemFields: [
        { key: "title", label: "العنوان" },
        { key: "cover", label: "صورة الغلاف", type: "image" },
        { key: "video", label: "الفيديو", type: "video" },
        { key: "link", label: "رابط المنشور", type: "link" },
      ],
    },
    { type: "actions", key: "actions", label: "الأزرار", group: "content", max: 2 },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "طريقة العرض",
      group: "layout",
      options: [
        { value: "fan", label: "كروت مفرودة" },
        { value: "center", label: "سلايدر والأوسط أكبر" },
        { value: "slider", label: "سلايدر" },
        { value: "deck", label: "كروت متراكبة" },
        { value: "row", label: "صف ثابت" },
      ],
    },
  ]),
});
