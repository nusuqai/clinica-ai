"use client";

import { Star } from "lucide-react";
import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import type { Field } from "@/lib/website/fields";
import {
  t,
  type Background,
  type L10n,
  type Locale,
  type SiteData,
  type SiteDoctor,
  type SitePrice,
} from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { accentVars } from "@/lib/website/colors";
import { ALIGN_COLUMN, ALIGN_OPTIONS, type Align } from "../align";
import { Frame } from "../frame";
import {
  BUTTON_LOOKS,
  Container,
  useBackground,
  useEmbedded,
  useInView,
  type ButtonLook,
} from "../parts";
import { useSite, A } from "../site-root";

export type FieldOf<C> = Field & { key: keyof C & string };

// ─── Options every section has ─────────────────────────────────────────────────

export interface SectionConfig {
  heading: L10n;
  intro: L10n;
  align: Align;
  background: Background;
  accentColor: string | null;
  maxWidth: number;
  paddingY: number;
  radius: number;
}

export const SECTION_DEFAULTS: SectionConfig = {
  heading: { ar: "", en: "" },
  intro: { ar: "", en: "" },
  align: "start",
  background: { type: "tone", tone: "page" },
  accentColor: null,
  maxWidth: 1240,
  paddingY: 96,
  radius: 16,
};

const ACCENT_FIELD = {
  type: "color",
  key: "accentColor",
  label: "لون هذا القسم",
  description: "يغيّر الأزرار والعلامات داخل القسم فقط.",
  group: "style",
} as const;

const SECTION_FIELDS: FieldOf<SectionConfig>[] = [
  { type: "text", key: "heading", label: "العنوان", group: "content" },
  {
    type: "text",
    key: "intro",
    label: "سطر تحت العنوان",
    description: "اتركه فارغًا لإخفائه.",
    group: "content",
    multiline: true,
  },
  {
    type: "select",
    key: "align",
    label: "محاذاة العنوان",
    group: "layout",
    options: ALIGN_OPTIONS,
  },
  { type: "background", key: "background", label: "الخلفية", group: "style" },
  ACCENT_FIELD,
];

export const SIZE_FIELDS: FieldOf<Pick<SectionConfig, "maxWidth" | "paddingY" | "radius">>[] = [
  {
    type: "number",
    key: "maxWidth",
    label: "أقصى عرض للمحتوى",
    group: "layout",
    min: 720,
    max: 1600,
    step: 10,
    unit: "px",
    advanced: true,
  },
  {
    type: "number",
    key: "paddingY",
    label: "المسافة أعلى وأسفل",
    description: "تقل تلقائيًا على الهاتف.",
    group: "layout",
    min: 0,
    max: 200,
    step: 4,
    unit: "px",
    advanced: true,
  },
  {
    type: "number",
    key: "radius",
    label: "استدارة الحواف",
    group: "style",
    min: 0,
    max: 48,
    unit: "px",
    advanced: true,
  },
];

/** The shared options plus the section's own. */
export const sectionFields = <C extends SectionConfig>(own: FieldOf<C>[]) =>
  [...SECTION_FIELDS, ...own, ...SIZE_FIELDS] as FieldOf<C>[];

/** Background, spacing, width and the entrance: the outside of every section. */
export function Section({
  id,
  config: c,
  className,
  children,
}: {
  /** Anchor the menus link to. */
  id?: string;
  config: Pick<SectionConfig, "background" | "maxWidth" | "paddingY"> & {
    accentColor?: string | null;
  };
  className?: string;
  children: ReactNode;
}) {
  const band = useBackground(c.background);
  const view = useInView<HTMLElement>();
  const { palette } = useSite();
  const accent = accentVars(c.accentColor ?? null, c.background, palette) as CSSProperties;
  if (useEmbedded())
    return (
      <div style={accent} className={className}>
        {children}
      </div>
    );
  return (
    <section id={id} {...band} {...view} style={{ ...band.style, ...accent }}>
      <Container maxWidth={c.maxWidth}>
        <div className={className} style={{ paddingBlock: `min(${c.paddingY}px, 16vw)` }}>
          {children}
        </div>
      </Container>
    </section>
  );
}

const TopHeadingContext = createContext(false);
/** True around the section whose heading is the title of the whole page. */
export const TopHeadingProvider = TopHeadingContext.Provider;

const EagerContext = createContext(false);
/** True around what is on screen first, so its pictures do not wait. */
export const EagerProvider = EagerContext.Provider;

export function SectionHead({
  config: c,
  action,
  stacked = false,
  className,
}: {
  config: Pick<SectionConfig, "heading" | "intro" | "align">;
  /** Sits at the far end of the heading row. */
  action?: ReactNode;
  /** In a narrow column: the action goes under the heading. */
  stacked?: boolean;
  className?: string;
}) {
  const { locale } = useSite();
  const heading = t(c.heading, locale);
  const Heading = useContext(TopHeadingContext) ? "h1" : "h2";
  const intro = t(c.intro, locale);
  if (!heading && !intro && !action) return null;
  return (
    <div
      className={cn(
        "site-rise mb-10 flex flex-col gap-5 md:mb-12",
        ALIGN_COLUMN[c.align],
        !stacked && c.align !== "center" && "md:items-end md:justify-between",
        // The heading takes the end of the line, so the action moves to its start.
        !stacked && c.align === "start" && "md:flex-row",
        !stacked && c.align === "end" && "md:flex-row-reverse",
        className
      )}
    >
      <div className="max-w-2xl">
        {heading && (
          <Heading className="site-heading text-[length:var(--step-4)] text-heading">
            {heading}
          </Heading>
        )}
        {intro && (
          <p className="mt-3 whitespace-pre-line text-[length:var(--step-1)] text-muted-foreground">
            {intro}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

// ─── Options every hero has ────────────────────────────────────────────────────

export interface HeroConfig {
  heading: L10n;
  text: L10n;
  buttonLabel: L10n;
  buttonLook: ButtonLook;
  headingGradient: boolean;
  background: Background;
  accentColor: string | null;
  maxWidth: number;
  paddingY: number;
  radius: number;
}

export const HERO_DEFAULTS: HeroConfig = {
  heading: { ar: "", en: "" },
  text: { ar: "", en: "" },
  buttonLabel: { ar: "احجز موعدك", en: "Book a visit" },
  buttonLook: "solid",
  headingGradient: false,
  background: { type: "tone", tone: "page" },
  accentColor: null,
  maxWidth: 1240,
  paddingY: 72,
  radius: 20,
};

const HERO_FIELDS: FieldOf<HeroConfig>[] = [
  { type: "text", key: "heading", label: "العنوان الكبير", group: "content", multiline: true },
  { type: "text", key: "text", label: "النص تحته", group: "content", multiline: true },
  { type: "text", key: "buttonLabel", label: "نص زر الحجز", group: "content" },
  { type: "background", key: "background", label: "الخلفية", group: "style" },
  {
    type: "select",
    key: "buttonLook",
    label: "شكل زر الحجز",
    group: "style",
    options: BUTTON_LOOKS,
  },
  { type: "boolean", key: "headingGradient", label: "تلوين العنوان بالتدرج", group: "style" },
  ACCENT_FIELD,
];

export const heroFields = <C extends HeroConfig>(own: FieldOf<C>[]) =>
  [...HERO_FIELDS, ...own, ...SIZE_FIELDS] as FieldOf<C>[];

export function HeroHeading({
  config: c,
  className,
}: {
  config: Pick<HeroConfig, "heading" | "headingGradient">;
  className?: string;
}) {
  const { locale } = useSite();
  return (
    <h1
      className={cn(
        "site-heading site-rise whitespace-pre-line",
        c.headingGradient ? "site-heading-gradient" : "text-heading",
        className
      )}
    >
      {t(c.heading, locale)}
    </h1>
  );
}

// ─── Clinic data, worded ───────────────────────────────────────────────────────

const tag = (locale: Locale) => (locale === "ar" ? "ar-EG" : "en-US");

export const formatNumber = (n: number, locale: Locale) =>
  new Intl.NumberFormat(tag(locale)).format(n);

export const formatMoney = (n: number, locale: Locale) =>
  locale === "ar" ? `${formatNumber(n, locale)} ج.م` : `EGP ${formatNumber(n, locale)}`;

/** "٦٠ يومًا", "٥ أيام": the right plural in both languages. */
export const formatUnit = (n: number, unit: "day" | "minute" | "year", locale: Locale) =>
  new Intl.NumberFormat(tag(locale), { style: "unit", unit, unitDisplay: "long" }).format(n);

/** "ينتهي خلال ٥ أيام" / "Ends in 5 days". */
export function formatEnds(iso: string, locale: Locale): string {
  const days = Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
  const when = new Intl.RelativeTimeFormat(tag(locale), { numeric: "auto" }).format(days, "day");
  return locale === "ar" ? `ينتهي ${when}` : `Ends ${when}`;
}

/** A price as the clinic set it, never a made-up figure when it is decided later. */
export function priceText(price: SitePrice | null, locale: Locale): string {
  const ar = locale === "ar";
  const money = (n: number) => formatMoney(n, locale);
  const later = ar ? "يحدد بعد الكشف" : "Set after examination";
  if (!price) return later;
  switch (price.type) {
    case "fixed":
      return price.amount ? money(price.amount) : ar ? "مجانًا" : "Free";
    case "from":
      return `${ar ? "من" : "From"} ${money(price.amount)}`;
    case "unit":
      return `${money(price.amount)} / ${t(price.unit, locale)}`;
    case "after":
      if (price.min === null || price.max === null) return later;
      return ar
        ? `${formatNumber(price.min, locale)} – ${money(price.max)}`
        : `${money(price.min)} – ${formatNumber(price.max, locale)}`;
  }
}

export const specialtyOf = (data: SiteData, id: string | null) =>
  data.specialties.find((s) => s.id === id);

export const branchNames = (data: SiteData, ids: string[], locale: Locale) =>
  data.branches
    .filter((b) => ids.includes(b.id))
    .map((b) => t(b.name, locale))
    .join(locale === "ar" ? "، " : ", ");

/** A service's or doctor's name, opening its page where the website has one. */
/** In its own direction, so "1500 Pulses" keeps its order inside Arabic. */
export function RecordName({ record }: { record: { name: L10n; href?: string | null } }) {
  const { locale } = useSite();
  const name = t(record.name, locale);
  return record.href ? (
    <A href={record.href} className="underline-offset-4 hover:underline">
      <bdi>{name}</bdi>
    </A>
  ) : (
    <bdi>{name}</bdi>
  );
}

// ─── Small shared pieces ───────────────────────────────────────────────────────

const WIDTHS = [384, 640, 828, 1200, 1920];
/** Smaller copies of an uploaded picture, so a phone does not download a wide one. */
const photoSizes = (src: string) =>
  src.includes("/website-media/")
    ? {
        srcSet: WIDTHS.map(
          (w) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75 ${w}w`
        ).join(", "),
        sizes: "(min-width: 1024px) 50vw, 100vw",
      }
    : {};

/** Fills its box. Alt is empty unless the photo says something the text does not. */
export function Photo({
  src,
  alt = "",
  position = "center",
  className,
}: {
  src: string;
  alt?: string;
  position?: string;
  className?: string;
}) {
  const { live } = useSite();
  const eager = useContext(EagerContext);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt || live?.alts[src] || ""}
      {...(live && photoSizes(src))}
      {...(live && !eager && { loading: "lazy" as const })}
      decoding="async"
      className={cn("size-full object-cover", className)}
      style={{ objectPosition: position }}
    />
  );
}

/** The doctor's photo; without one, the first letter of their name. */
export function DoctorPhoto({
  doctor,
  view,
  className,
  style,
}: {
  doctor: SiteDoctor;
  /** The section's `imageView`: how the photo sits, on each screen size. */
  view?: unknown;
  className?: string;
  style?: CSSProperties;
}) {
  const { locale } = useSite();
  const name = t(doctor.name, locale);
  return (
    <Frame view={view} className={cn("overflow-hidden bg-secondary", className)} style={style}>
      {doctor.photoUrl ? (
        <Photo src={doctor.photoUrl} alt={name} position="55% 15%" />
      ) : (
        <div
          data-tone="gradient-brand"
          aria-hidden
          className="flex size-full items-center justify-center"
        >
          <svg viewBox="0 0 100 100" className="site-heading size-full fill-current">
            <text x="50" y="62" textAnchor="middle" fontSize="36">
              {name.replace(/^(د\.|Dr\.)\s*/, "")[0]}
            </text>
          </svg>
        </div>
      )}
    </Frame>
  );
}

export function Rating({ value }: { value: number }) {
  const { locale } = useSite();
  return (
    <span
      role="img"
      aria-label={locale === "ar" ? `${value} من ٥` : `${value} out of 5`}
      className="flex gap-0.5 text-brand-ink"
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("size-4", n <= value && "fill-current")} />
      ))}
    </span>
  );
}

/** "أقرب موعد: اليوم ٦:٣٠ م", or an honest line when nothing is open. */
export function NextSlot({ doctor, className }: { doctor: SiteDoctor; className?: string }) {
  const { locale } = useSite();
  const ar = locale === "ar";
  return (
    <p className={className}>
      {doctor.nextSlot ? (
        <>
          <span className="text-muted-foreground">{ar ? "أقرب موعد: " : "Next visit: "}</span>
          <span className="font-bold text-heading">{t(doctor.nextSlot, locale)}</span>
        </>
      ) : (
        <span className="text-muted-foreground">
          {ar ? "المواعيد بالاتصال" : "Call for appointments"}
        </span>
      )}
    </p>
  );
}

// ─── The panel beside a deck of cards ──────────────────────────────────────────

export interface PanelConfig {
  showPanel: boolean;
  panelImage: string | null;
}
export const PANEL_DEFAULTS: PanelConfig = {
  showPanel: true,
  panelImage: "/landing/summary-bg.jpg",
};
export const PANEL_FIELDS: FieldOf<PanelConfig>[] = [
  {
    type: "boolean",
    key: "showPanel",
    label: "لوحة بجوار الكروت",
    description: "اسم الكارت الظاهر وتفاصيله وترتيبه.",
    group: "layout",
    when: { key: "layout", in: ["deck"] },
  },
  {
    type: "image",
    key: "panelImage",
    label: "صورة اللوحة",
    group: "content",
    when: [
      { key: "layout", in: ["deck"] },
      { key: "showPanel", in: [true] },
    ],
  },
];
