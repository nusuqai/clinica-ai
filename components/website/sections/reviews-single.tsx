"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { t } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import { useSite } from "../site-root";
import {
  Rating,
  SECTION_DEFAULTS,
  Section,
  formatNumber,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  showRating: boolean;
}

function SingleReviews({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const [index, setIndex] = useState(0);
  const total = data.reviews.length;
  const review = data.reviews[index % total];
  if (!review) return null;

  const ar = locale === "ar";
  const centered = c.align === "center";
  const arrow =
    "flex size-12 items-center justify-center border border-border transition-colors [transition-duration:var(--motion-fast)] hover:bg-secondary";
  const step = (by: number) => setIndex((i) => (i + by + total) % total);

  return (
    <Section id="reviews" config={c}>
      <div className={cn("site-rise", centered && "flex flex-col items-center text-center")}>
        <h2 className="text-[length:var(--step-1)] text-muted-foreground">
          {t(c.heading, locale)}
        </h2>
        {t(c.intro, locale) && <p className="mt-1">{t(c.intro, locale)}</p>}
        {/* Reserves room for a long review, so the page does not jump. */}
        <div aria-live="polite" className="mt-6 min-h-[230px] lg:min-h-[260px]">
          <blockquote
            key={review.id}
            className="site-heading max-w-4xl text-[length:var(--step-4)] text-heading duration-300 animate-in fade-in"
          >
            {t(review.text, locale)}
          </blockquote>
        </div>
        <div
          className={cn(
            "flex w-full flex-wrap items-center gap-6 border-t border-border pt-6",
            centered ? "justify-center" : "justify-between"
          )}
        >
          <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-1")}>
            <span className="font-bold text-heading">{t(review.author, locale)}</span>
            {review.about && (
              <span className="text-muted-foreground">{t(review.about, locale)}</span>
            )}
            {c.showRating && <Rating value={review.rating} />}
          </div>
          {total > 1 && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={ar ? "الرأي السابق" : "Previous review"}
                onClick={() => step(-1)}
                className={arrow}
                style={{ borderRadius: c.radius }}
              >
                <ChevronLeft className="size-5 rtl:rotate-180" />
              </button>
              <span className="min-w-12 text-center tabular-nums">
                {formatNumber(index + 1, locale)} / {formatNumber(total, locale)}
              </span>
              <button
                type="button"
                aria-label={ar ? "الرأي التالي" : "Next review"}
                onClick={() => step(1)}
                className={arrow}
                style={{ borderRadius: c.radius }}
              >
                <ChevronRight className="size-5 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}

export const singleReviews = defineComponent<Config>({
  id: "reviews-single",
  category: "reviews",
  name: "رأي واحد كبير",
  description:
    "رأي واحد بخط كبير والتنقل بين البقية بالأسهم. اختره عندما تكون الآراء قليلة لكنها قوية.",
  needs: "reviews",
  Component: SingleReviews,
  defaults: {
    ...SECTION_DEFAULTS,
    background: { type: "tone", tone: "primary" },
    heading: { ar: "من كلام مرضانا", en: "In our patients' words" },
    showRating: true,
    radius: 12,
  },
  fields: sectionFields<Config>([
    { type: "boolean", key: "showRating", label: "التقييم بالنجوم", group: "content" },
  ]),
});
