"use client";

import { bookLink } from "@/lib/website/links";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { t } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { SiteButton, rise, tabIds } from "../parts";
import { useSite } from "../site-root";
import {
  DoctorPhoto,
  NextSlot,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  branchNames,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  photoSide: "start" | "end";
  showBio: boolean;
}

function SpotlightDoctors({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  if (!data.doctors.length) return null;
  return (
    <Section id="doctors" config={c}>
      <SectionHead config={c} />
      <TabsPrimitive.Root
        defaultValue={data.doctors[0].id}
        orientation="vertical"
        dir={locale === "ar" ? "rtl" : "ltr"}
        className={cn(
          "site-rise grid gap-8 lg:gap-16",
          c.photoSide === "end" ? "lg:grid-cols-[1fr_1.15fr]" : "lg:grid-cols-[1.15fr_1fr]"
        )}
        style={rise(1)}
      >
        <TabsPrimitive.List
          aria-label={t(c.heading, locale)}
          className={cn("flex flex-col self-center", c.photoSide === "start" && "lg:order-2")}
        >
          {data.doctors.map((d) => (
            <TabsPrimitive.Trigger
              key={d.id}
              value={d.id}
              {...tabIds("spotlight", d.id).trigger}
              className="group border-b border-border py-4 text-start transition-opacity [transition-duration:var(--motion-fast)] last:border-0 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-heading lg:py-5"
            >
              <span className="site-heading block text-[length:var(--step-3)] group-data-[state=active]:text-heading lg:text-[length:var(--step-4)]">
                {t(d.name, locale)}
              </span>
              <span className="block group-data-[state=active]:text-brand-ink">
                {t(d.title, locale)}
              </span>
            </TabsPrimitive.Trigger>
          ))}
        </TabsPrimitive.List>
        {data.doctors.map((d) => (
          <TabsPrimitive.Content
            key={d.id}
            value={d.id}
            {...tabIds("spotlight", d.id).panel}
            className="min-w-0"
          >
            <DoctorPhoto
              view={c.imageView}
              doctor={d}
              className="aspect-[4/3]"
              style={{ borderRadius: c.radius }}
            />
            {c.showBio && <p className="mt-6 text-[length:var(--step-1)]">{t(d.bio, locale)}</p>}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-5">
              <div>
                <NextSlot doctor={d} />
                <p className="text-muted-foreground">{branchNames(data, d.branchIds, locale)}</p>
              </div>
              <SiteButton href={bookLink({ doctor: d.id })} radius={c.radius * 0.7} size="lg">
                {locale === "ar" ? "احجز مع الطبيب" : "Book this doctor"}
              </SiteButton>
            </div>
          </TabsPrimitive.Content>
        ))}
      </TabsPrimitive.Root>
    </Section>
  );
}

export const spotlightDoctors = defineDesign<Config>({
  id: "doctors-spotlight",
  name: "طبيب في الضوء",
  description:
    "أسماء الأطباء بخط كبير، ومن تختاره تظهر صورته ونبذته. اختره لفريق صغير من ٢ إلى ٦ أطباء.",
  needs: "doctors",
  uses: ["doctors"],
  Component: SpotlightDoctors,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    background: { type: "tone", tone: "gradient-deep" },
    heading: { ar: "من سيعالجك", en: "Who will treat you" },
    photoSide: "end",
    showBio: true,
  },
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض صور الأطباء",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
    },
    { type: "boolean", key: "showBio", label: "نبذة الطبيب", group: "content" },
    {
      type: "select",
      key: "photoSide",
      label: "مكان الصورة",
      group: "layout",
      options: [
        { value: "end", label: "بعد الأسماء" },
        { value: "start", label: "قبل الأسماء" },
      ],
    },
  ]),
});
