"use client";

import { bookLink } from "@/lib/website/links";
import { useState } from "react";
import { t } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { SiteButton, rise } from "../parts";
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
  RecordName,
} from "./shared";

interface Config extends SectionConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  showFilter: boolean;
  showPhotos: boolean;
}

function DirectoryDoctors({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const [branchId, setBranchId] = useState<string | null>(null);
  const ar = locale === "ar";
  const doctors = data.doctors.filter((d) => !branchId || d.branchIds.includes(branchId));
  const options = [
    { id: null, name: { ar: "كل الفروع", en: "All branches" } },
    ...data.branches.map(({ id, name }) => ({ id, name })),
  ];

  return (
    <Section id="doctors" config={c}>
      <SectionHead
        config={c}
        action={
          c.showFilter &&
          data.branches.length > 1 && (
            <div
              role="group"
              aria-label={ar ? "اختر الفرع" : "Choose a branch"}
              className="flex flex-wrap gap-2"
            >
              {options.map((o) => (
                <button
                  key={o.id ?? "all"}
                  type="button"
                  aria-pressed={branchId === o.id}
                  onClick={() => setBranchId(o.id)}
                  className={cn(
                    "min-h-11 border px-4 transition-colors [transition-duration:var(--motion-fast)]",
                    branchId === o.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:bg-secondary"
                  )}
                  style={{ borderRadius: c.radius }}
                >
                  {t(o.name, locale)}
                </button>
              ))}
            </div>
          )
        }
      />
      <ul className="site-rise border-t border-border" style={rise(1)}>
        {doctors.map((d) => (
          <li
            key={d.id}
            className="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-4 border-b border-border py-6 lg:grid-cols-[auto_1.2fr_1.4fr_1fr_auto] lg:gap-x-8"
          >
            {c.showPhotos ? (
              <DoctorPhoto
                view={c.imageView}
                doctor={d}
                className="size-20 lg:size-24"
                style={{ borderRadius: c.radius }}
              />
            ) : (
              <span />
            )}
            <div>
              <h3 className="site-heading text-[length:var(--step-2)] text-heading">
                <RecordName record={d} />
              </h3>
              <p className="text-brand-ink">{t(d.title, locale)}</p>
            </div>
            <p className="col-span-2 text-muted-foreground lg:col-span-1">
              {t(d.expertise, locale)}
            </p>
            <div className="col-span-2 lg:col-span-1">
              <NextSlot doctor={d} />
              <p className="text-muted-foreground">{branchNames(data, d.branchIds, locale)}</p>
            </div>
            <SiteButton
              href={bookLink({ doctor: d.id })}
              radius={c.radius * 0.7}
              className="col-span-2 w-full lg:col-span-1 lg:w-auto"
            >
              {ar ? "احجز" : "Book"}
            </SiteButton>
          </li>
        ))}
        {!doctors.length && (
          <li className="py-12 text-center text-muted-foreground">
            {ar
              ? "لا يوجد أطباء في هذا الفرع حاليًا. جرّب فرعًا آخر."
              : "No doctors at this branch right now. Try another branch."}
          </li>
        )}
      </ul>
    </Section>
  );
}

export const directoryDoctors = defineDesign<Config>({
  id: "doctors-directory",
  name: "دليل الأطباء",
  description:
    "صف واحد لكل طبيب بكل معلوماته، مع اختيار الفرع. اختره لمركز به أطباء كثيرون أو بدون صور.",
  needs: "doctors",
  uses: ["doctors", "branches"],
  Component: DirectoryDoctors,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    heading: { ar: "دليل الأطباء", en: "Find a doctor" },
    showFilter: true,
    showPhotos: true,
    radius: 12,
  },
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض صور الأطباء",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
      when: { key: "showPhotos", in: [true] },
    },
    { type: "boolean", key: "showPhotos", label: "صور الأطباء", group: "content" },
    { type: "boolean", key: "showFilter", label: "اختيار الفرع", group: "content" },
  ]),
});
