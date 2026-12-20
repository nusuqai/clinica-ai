"use client";

import { Quote } from "lucide-react";
import { Fragment } from "react";
import type { ActionItem } from "@/lib/website/fields";
import { t, type ReviewSource, type SiteReview } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { ALIGN_ROW } from "../align";
import { defineDesign, type SectionProps } from "../define";
import { Marquee, Slider } from "../carousel";
import { Deck } from "../deck";
import { rise } from "../parts";
import { useSite, A } from "../site-root";
import { Actions, RatingLine, SOURCES } from "./kit";
import {
  Photo,
  Rating,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  reviewIds: string[];
  source: "all" | ReviewSource;
  layout: "cards" | "center" | "stream" | "deck";
  showAverage: boolean;
  showSource: boolean;
  autoplay: boolean;
  actions: ActionItem[];
}

function ReviewsSlider({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const reviews = data.reviews.filter(
    (r) =>
      (!c.reviewIds.length || c.reviewIds.includes(r.id)) &&
      (c.source === "all" || r.source === c.source)
  );
  if (!reviews.length) return null;
  const ratings = data.ratings.filter((r) => c.source === "all" || r.source === c.source);
  const heading = t(c.heading, locale);

  const card = (r: SiteReview, large = false) => (
    <Card review={r} large={large} showSource={c.showSource} radius={c.radius} />
  );

  return (
    <Section id="reviews" config={c}>
      <SectionHead
        config={c}
        action={
          c.showAverage && ratings.length > 0 ? (
            <div className="flex flex-wrap gap-x-8 gap-y-4">
              {ratings.map((r) => (
                <RatingLine key={r.source} rating={r} />
              ))}
            </div>
          ) : undefined
        }
      />

      {c.layout === "cards" && (
        <Slider label={heading} itemWidth="min(84vw, 380px)" autoplay={c.autoplay}>
          {reviews.map((r) => (
            <div key={r.id} className="h-full">
              {card(r)}
            </div>
          ))}
        </Slider>
      )}

      {c.layout === "center" && (
        <Slider label={heading} itemWidth="min(86vw, 640px)" focusCenter autoplay={c.autoplay}>
          {reviews.map((r) => (
            <div key={r.id} className="h-full">
              {card(r, true)}
            </div>
          ))}
        </Slider>
      )}

      {c.layout === "stream" && (
        <div className="space-y-4">
          {/* With few reviews a second row would only repeat the first. */}
          {(reviews.length > 3
            ? [reviews.filter((_, i) => i % 2 === 0), reviews.filter((_, i) => i % 2)]
            : [reviews]
          ).map((row, i) => (
            <Marquee key={i} seconds={row.length * 16 + 12} reverse={i === 1} label={heading}>
              {row.map((r) => (
                <div key={r.id} className="h-full w-[min(80vw,360px)]">
                  {card(r)}
                </div>
              ))}
            </Marquee>
          ))}
        </div>
      )}

      {c.layout === "deck" && (
        <Deck label={heading} width={560} radius={c.radius * 1.3}>
          {reviews.map((r) => (
            <Fragment key={r.id}>{card(r, true)}</Fragment>
          ))}
        </Deck>
      )}
      <Actions items={c.actions} radius={c.radius} className={cn("mt-10", ALIGN_ROW[c.align])} />
    </Section>
  );
}

function Card({
  review: r,
  large,
  showSource,
  radius,
}: {
  review: SiteReview;
  large: boolean;
  showSource: boolean;
  radius: number;
}) {
  const { locale } = useSite();
  const { Icon, label } = SOURCES[r.source];
  const author = t(r.author, locale);
  const source = (
    <>
      <Icon className="size-4 shrink-0" />
      {t(label, locale)}
    </>
  );
  return (
    <figure
      className={cn(
        "flex h-full flex-col border border-border bg-surface",
        large ? "p-7 md:p-10" : "p-6"
      )}
      style={{ borderRadius: radius * (large ? 1.3 : 1) }}
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <Rating value={r.rating} />
        {large && <Quote aria-hidden className="size-8 text-brand-ink opacity-40" />}
      </div>
      <blockquote
        className={cn(
          "flex-1 text-heading",
          large ? "site-heading text-[length:var(--step-2)] leading-relaxed" : ""
        )}
      >
        {t(r.text, locale)}
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary font-bold text-brand-ink"
        >
          {r.photoUrl ? <Photo src={r.photoUrl} /> : author[0]}
        </span>
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block font-bold text-heading">{author}</span>
          {r.about && (
            <span className="block text-[length:var(--step-sm)]">{t(r.about, locale)}</span>
          )}
        </span>
        {showSource &&
          (r.url ? (
            <A
              href={r.url}
              className="flex min-h-11 items-center gap-1.5 text-[length:var(--step-sm)] text-muted-foreground hover:text-brand-ink hover:underline"
            >
              {source}
            </A>
          ) : (
            <span className="flex items-center gap-1.5 text-[length:var(--step-sm)] text-muted-foreground">
              {source}
            </span>
          ))}
      </figcaption>
    </figure>
  );
}

export const sliderReviews = defineDesign<Config>({
  id: "reviews-slider",
  name: "سلايدر الآراء ومصدرها",
  description:
    "آراء تتحرك، ومع كل رأي مصدره: جوجل، فيسبوك، إنستجرام، أو كتبه المريض للعيادة. ومتوسط التقييم بجوار العنوان.",
  needs: "reviews",
  uses: ["reviews", "ratings"],
  Component: ReviewsSlider,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "مرضانا يتكلمون", en: "Our patients, in their words" },
    background: { type: "tone", tone: "muted" },
    reviewIds: [],
    source: "all",
    layout: "cards",
    showAverage: true,
    showSource: true,
    autoplay: true,
    actions: [],
  },
  variants: [
    { id: "cards", name: "سلايدر بطاقات", config: {} },
    {
      id: "center",
      name: "رأي كبير في المنتصف",
      config: {
        layout: "center",
        align: "center",
        background: { type: "tone", tone: "gradient-deep" },
      },
    },
    {
      id: "stream",
      name: "صفان متعاكسان",
      config: { layout: "stream", align: "center", background: { type: "tone", tone: "page" } },
    },
    {
      id: "deck",
      name: "كروت متراكبة",
      config: {
        layout: "deck",
        align: "center",
        background: { type: "tone", tone: "gradient-soft" },
      },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "records",
      key: "reviewIds",
      from: "reviews",
      label: "الآراء المعروضة",
      group: "content",
    },
    {
      type: "select",
      key: "source",
      label: "المصدر",
      group: "content",
      options: [
        { value: "all", label: "كل المصادر" },
        ...Object.entries(SOURCES).map(([value, s]) => ({ value, label: s.label.ar })),
      ],
    },
    { type: "boolean", key: "showAverage", label: "متوسط التقييم", group: "content" },
    { type: "boolean", key: "showSource", label: "مصدر كل رأي", group: "content" },
    { type: "actions", key: "actions", label: "الأزرار", group: "content", max: 2 },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الحركة",
      group: "layout",
      options: [
        { value: "cards", label: "سلايدر بطاقات" },
        { value: "center", label: "رأي كبير في المنتصف" },
        { value: "stream", label: "صفان يتحركان" },
        { value: "deck", label: "كروت متراكبة" },
      ],
    },
    {
      type: "boolean",
      key: "autoplay",
      label: "ينتقل وحده",
      description: "يتوقف عندما يشير الزائر إليه.",
      group: "layout",
      when: { key: "layout", in: ["cards", "center"] },
    },
  ]),
});
