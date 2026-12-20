"use client";

import { t, type L10n, type SiteService } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { useSite } from "../site-root";
import { Picture, serviceImage } from "./kit";
import {
  Crumbs,
  Facts,
  Paragraphs,
  RECORD_DEFAULTS,
  RecordActions,
  recordFields,
  useService,
  type RecordConfig,
} from "./record-parts";
import { Section, formatUnit, priceText, specialtyOf } from "./shared";

interface Config extends RecordConfig {
  layout: "split" | "banner" | "sheet";
  showPrice: boolean;
  showDuration: boolean;
  preparationHeading: L10n;
}

function ServiceRecord({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const service = useService(data);
  if (!service) return null;
  const specialty = specialtyOf(data, service.specialtyId);
  const description = t(service.description, locale);

  const title = (size: string) => (
    <div className="space-y-3">
      <h1 className={cn("site-heading text-heading", size)}>
        <bdi>{t(service.name, locale)}</bdi>
      </h1>
      {description && <p className="max-w-[60ch] text-[length:var(--step-1)]">{description}</p>}
    </div>
  );
  const facts = (
    <Facts
      items={[
        {
          label: { ar: "السعر", en: "Price" },
          value: c.showPrice && priceText(service.price, locale),
        },
        {
          label: { ar: "مدة الجلسة", en: "Visit length" },
          value:
            c.showDuration &&
            service.durationMin &&
            formatUnit(service.durationMin, "minute", locale),
        },
        { label: { ar: "التخصص", en: "Specialty" }, value: specialty && t(specialty.name, locale) },
      ]}
    />
  );
  const actions = (
    <RecordActions config={c} record={{ service }} className="flex flex-wrap gap-3" />
  );
  const picture = (className: string) => (
    <div className={cn("overflow-hidden", className)} style={{ borderRadius: c.radius }}>
      <Picture src={serviceImage(data, service)} icon={specialty?.icon ?? ""} />
    </div>
  );
  const story = <Story service={service} config={c} />;

  if (c.layout === "banner")
    return (
      <Section id="service" config={c}>
        <Crumbs kind="service" className="mb-2" />
        {picture("aspect-[4/3] sm:aspect-[21/9]")}
        {/* The panel overlaps the photo, so the name is read with it. */}
        <div
          data-tone="surface"
          className="relative z-10 mx-3 -mt-14 grid gap-8 p-6 sm:mx-8 sm:-mt-24 sm:p-9 lg:grid-cols-[1.5fr_1fr] lg:gap-14"
          style={{ borderRadius: c.radius }}
        >
          <div className="space-y-6">
            {title("text-[length:var(--step-5)]")}
            {actions}
          </div>
          {facts}
        </div>
        <div className="mx-auto mt-12 max-w-3xl">{story}</div>
      </Section>
    );

  if (c.layout === "sheet")
    return (
      <Section id="service" config={c}>
        <Crumbs kind="service" className="mb-4" />
        <div className="grid items-start gap-10 lg:grid-cols-[1.7fr_1fr] lg:gap-20">
          <div className="space-y-10">
            {title("text-[length:var(--step-6)]")}
            {story}
          </div>
          <aside
            data-tone="muted"
            className="space-y-6 p-6 lg:sticky lg:top-28 lg:p-8"
            style={{ borderRadius: c.radius }}
          >
            {facts}
            <RecordActions
              config={c}
              record={{ service }}
              className="flex flex-col gap-3 [&>a]:w-full"
            />
          </aside>
        </div>
      </Section>
    );

  return (
    <Section id="service" config={c}>
      <Crumbs kind="service" className="mb-4" />
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
        {picture("aspect-[4/3] lg:order-2 lg:aspect-square")}
        <div className="space-y-7">
          {title("text-[length:var(--step-6)]")}
          {facts}
          {actions}
        </div>
      </div>
      <div className="mt-14 max-w-3xl empty:hidden">{story}</div>
    </Section>
  );
}

/** The long description, and what to do before coming. */
function Story({ service, config: c }: { service: SiteService; config: Config }) {
  const { locale } = useSite();
  const details = service.details && t(service.details, locale);
  const preparation = service.preparation && t(service.preparation, locale);
  const heading = t(c.preparationHeading, locale);
  if (!details && !(preparation && heading)) return null;
  return (
    <div className="space-y-10">
      {details && <Paragraphs text={details} />}
      {preparation && heading && (
        <div className="border-s-4 border-primary ps-5">
          <h2 className="site-heading mb-2 text-[length:var(--step-2)] text-heading">{heading}</h2>
          <Paragraphs text={preparation} />
        </div>
      )}
    </div>
  );
}

export const serviceRecord = defineDesign<Config>({
  id: "record-service",
  name: "تفاصيل الخدمة",
  description:
    "الاسم والوصف والسعر والمدة والتحضير للخدمة المفتوحة. توضع في صفحة «تفاصيل الخدمة» فقط.",
  uses: ["services", "specialties"],
  Component: ServiceRecord,
  defaults: {
    ...RECORD_DEFAULTS,
    layout: "split",
    showPrice: true,
    showDuration: true,
    preparationHeading: { ar: "قبل الموعد", en: "Before your visit" },
  },
  variants: [
    { id: "split", name: "صورة بجوار التفاصيل", config: {} },
    { id: "banner", name: "صورة عريضة وبطاقة فوقها", config: { layout: "banner" } },
    { id: "sheet", name: "نص وبطاقة سعر جانبية", config: { layout: "sheet" } },
  ],
  fields: recordFields<Config>([
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الشكل",
      group: "layout",
      options: [
        { value: "split", label: "صورة بجوار التفاصيل" },
        { value: "banner", label: "صورة عريضة" },
        { value: "sheet", label: "بطاقة جانبية" },
      ],
    },
    { type: "boolean", key: "showPrice", label: "السعر", group: "content" },
    { type: "boolean", key: "showDuration", label: "مدة الجلسة", group: "content" },
    {
      type: "text",
      key: "preparationHeading",
      label: "عنوان التحضير للموعد",
      description: "اتركه فارغًا لإخفاء التحضير.",
      group: "content",
    },
  ]),
});
