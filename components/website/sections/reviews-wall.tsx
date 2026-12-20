"use client";

import { t } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import { rise } from "../parts";
import { useSite } from "../site-root";
import {
  Rating,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  columns: "two" | "three";
  showRating: boolean;
  limit: number;
}

function WallReviews({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  return (
    <Section id="reviews" config={c}>
      <SectionHead config={c} />
      <ul className={cn("gap-5 md:columns-2", c.columns === "three" && "lg:columns-3")}>
        {data.reviews.slice(0, c.limit).map((r, i) => (
          <li
            key={r.id}
            className="site-rise mb-5 break-inside-avoid border border-border bg-surface p-6"
            style={{ ...rise(i), borderRadius: c.radius }}
          >
            {c.showRating && <Rating value={r.rating} />}
            {/* A short review speaks louder than a long one. */}
            <blockquote
              className={cn(
                "mt-3",
                t(r.text, locale).length < 45 &&
                  "site-heading text-[length:var(--step-3)] text-heading"
              )}
            >
              {t(r.text, locale)}
            </blockquote>
            <p className="mt-5">
              <span className="font-bold text-heading">{t(r.author, locale)}</span>
              {r.about && (
                <span className="block text-[length:var(--step-sm)] text-muted-foreground">
                  {t(r.about, locale)}
                </span>
              )}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export const wallReviews = defineComponent<Config>({
  id: "reviews-wall",
  category: "reviews",
  name: "حائط الآراء",
  description: "آراء كثيرة بأطوال مختلفة بجوار بعضها، والقصير منها يظهر بخط كبير.",
  needs: "reviews",
  Component: WallReviews,
  defaults: {
    ...SECTION_DEFAULTS,
    background: { type: "tone", tone: "gradient-soft" },
    heading: { ar: "قالوا عن زيارتهم", en: "What patients say" },
    columns: "three",
    showRating: true,
    limit: 9,
  },
  fields: sectionFields<Config>([
    { type: "boolean", key: "showRating", label: "التقييم بالنجوم", group: "content" },
    {
      type: "number",
      key: "limit",
      label: "أقصى عدد للآراء",
      group: "content",
      min: 2,
      max: 18,
    },
    {
      type: "select",
      key: "columns",
      label: "عدد الأعمدة",
      group: "layout",
      options: [
        { value: "three", label: "ثلاثة" },
        { value: "two", label: "اثنان" },
      ],
    },
  ]),
});
