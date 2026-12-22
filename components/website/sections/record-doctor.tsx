"use client";

import { t, type Background } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { useBackground } from "../parts";
import { useSite } from "../site-root";
import {
  Crumbs,
  Facts,
  Paragraphs,
  RECORD_DEFAULTS,
  RecordActions,
  recordFields,
  useDoctor,
  type RecordConfig,
} from "./record-parts";
import { DoctorPhoto, Section, branchNames, formatUnit, specialtyOf } from "./shared";

interface Config extends RecordConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  layout: "portrait" | "band" | "card";
  bandBackground: Background;
  showYears: boolean;
  showBranches: boolean;
}

function DoctorRecord({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const doctor = useDoctor(data);
  const band = useBackground(c.bandBackground);
  if (!doctor) return null;
  const specialty = specialtyOf(data, doctor.specialtyId);
  const title = t(doctor.title, locale);
  const expertise = t(doctor.expertise, locale);
  const bio = t(doctor.bio, locale);

  const name = (size: string) => (
    <div className="space-y-2">
      <h1 className={cn("site-heading text-heading", size)}>{t(doctor.name, locale)}</h1>
      {title && <p className="text-[length:var(--step-2)] text-brand-ink">{title}</p>}
    </div>
  );
  const facts = (
    <Facts
      items={[
        { label: { ar: "التخصص", en: "Specialty" }, value: specialty && t(specialty.name, locale) },
        {
          label: { ar: "الخبرة", en: "Experience" },
          value:
            c.showYears &&
            doctor.yearsOfExperience &&
            formatUnit(doctor.yearsOfExperience, "year", locale),
        },
        {
          label: { ar: "الفروع", en: "Branches" },
          value: c.showBranches && branchNames(data, doctor.branchIds, locale),
        },
        {
          label: { ar: "أقرب موعد", en: "Next visit" },
          value: doctor.nextSlot && t(doctor.nextSlot, locale),
        },
      ]}
    />
  );
  const about = (expertise || bio) && (
    <div className="space-y-6">
      {expertise && (
        <p className="site-heading max-w-[40ch] text-[length:var(--step-2)] text-heading">
          {expertise}
        </p>
      )}
      {bio && <Paragraphs text={bio} />}
    </div>
  );
  const actions = (className?: string) => (
    <RecordActions
      config={c}
      record={{ doctor }}
      className={cn("flex flex-wrap gap-3", className)}
    />
  );

  if (c.layout === "band")
    return (
      <Section id="doctor" config={c}>
        <Crumbs kind="doctor" className="mb-2" />
        {/* The photo stands on the lower edge of the colour. */}
        <div
          {...band}
          className="grid gap-x-12 overflow-hidden px-6 pt-8 sm:px-10 md:grid-cols-[1fr_minmax(0,380px)] lg:px-14"
          style={{ ...band.style, borderRadius: c.radius * 1.2 }}
        >
          <div className="space-y-7 self-center pb-8 md:pb-12">
            {name("text-[length:var(--step-6)]")}
            {actions()}
          </div>
          <DoctorPhoto
            view={c.imageView}
            doctor={doctor}
            className="aspect-[4/5] w-full max-w-[380px] self-end justify-self-center md:order-last"
            style={{ borderRadius: `${c.radius}px ${c.radius}px 0 0` }}
          />
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-[1.7fr_1fr] lg:gap-20">
          <div>{about}</div>
          {facts}
        </div>
      </Section>
    );

  if (c.layout === "card")
    return (
      <Section id="doctor" config={c}>
        <Crumbs kind="doctor" className="mb-4" />
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-7 text-center">
          <DoctorPhoto
            view={c.imageView}
            doctor={doctor}
            className="size-48 rounded-full sm:size-60"
          />
          {name("text-[length:var(--step-5)]")}
          {actions("justify-center")}
          <div className="w-full">{facts}</div>
        </div>
        <div className="mx-auto mt-10 max-w-3xl">{about}</div>
      </Section>
    );

  return (
    <Section id="doctor" config={c}>
      <Crumbs kind="doctor" className="mb-4" />
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <DoctorPhoto
          view={c.imageView}
          doctor={doctor}
          className="aspect-[4/5] max-h-[680px] w-full"
          style={{ borderRadius: c.radius }}
        />
        <div className="space-y-8 lg:pt-6">
          {name("text-[length:var(--step-6)]")}
          {about}
          {facts}
          {actions()}
        </div>
      </div>
    </Section>
  );
}

export const doctorRecord = defineDesign<Config>({
  id: "record-doctor",
  name: "صفحة الطبيب",
  description:
    "الصورة والنبذة والخبرة وأقرب موعد للطبيب المفتوحة صفحته. توضع في صفحة «تفاصيل الطبيب» فقط.",
  uses: ["doctors", "specialties", "branches"],
  Component: DoctorRecord,
  defaults: {
    ...RECORD_DEFAULTS,
    imageView: {},
    buttonLabel: { ar: "احجز مع الطبيب", en: "Book this doctor" },
    layout: "portrait",
    bandBackground: { type: "tone", tone: "gradient-brand" },
    showYears: true,
    showBranches: true,
  },
  variants: [
    { id: "portrait", name: "صورة كبيرة بجوار الكلام", config: {} },
    { id: "band", name: "شريط ملون بصورة", config: { layout: "band" } },
    { id: "card", name: "صورة دائرية في المنتصف", config: { layout: "card" } },
  ],
  fields: recordFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض صورة الطبيب",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
    },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الشكل",
      group: "layout",
      options: [
        { value: "portrait", label: "صورة كبيرة" },
        { value: "band", label: "شريط ملون" },
        { value: "card", label: "صورة دائرية" },
      ],
    },
    {
      type: "background",
      key: "bandBackground",
      label: "لون الشريط",
      group: "style",
      when: { key: "layout", in: ["band"] },
    },
    { type: "boolean", key: "showYears", label: "سنوات الخبرة", group: "content" },
    { type: "boolean", key: "showBranches", label: "الفروع", group: "content" },
  ]),
});
