"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronsLeftRight,
  Facebook,
  Instagram,
  MessageCircle,
  Phone as PhoneIcon,
  Play,
  UserRound,
} from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import type { ActionItem, ListItem } from "@/lib/website/fields";
import { linkKind } from "@/lib/website/links";
import {
  t,
  type L10n,
  type ReviewSource,
  type SiteData,
  type SiteRating,
  type SiteService,
} from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { CountUp, Lightbox, useCalm } from "../motion";
import { SiteButton, rise, specialtyIcon, useBackground } from "../parts";
import { useSite } from "../site-root";
import { Photo, formatNumber, specialtyOf, SIZE_FIELDS, type FieldOf } from "./shared";
import type { Background } from "@/lib/website/types";

/** Points with the reading direction. */
export function Forward({ className }: { className?: string }) {
  const { locale } = useSite();
  const Icon = locale === "ar" ? ArrowLeft : ArrowRight;
  return <Icon aria-hidden className={cn("size-4", className)} />;
}

/** The buttons of a section, each with its own destination and look. */
export function Actions({
  items,
  radius,
  size = "md",
  className,
}: {
  items: ActionItem[];
  radius: number;
  size?: "md" | "lg";
  className?: string;
}) {
  const { locale } = useSite();
  const shown = items.filter((a) => t(a.label, locale));
  if (!shown.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      {shown.map((a, i) => {
        const kind = linkKind(a.href);
        return (
          <SiteButton key={i} href={a.href} look={a.look} radius={radius} size={size}>
            {kind === "whatsapp" && <MessageCircle aria-hidden className="size-5" />}
            {kind === "call" && <PhoneIcon aria-hidden className="size-5" />}
            {t(a.label, locale)}
          </SiteButton>
        );
      })}
    </div>
  );
}

export const BOOK_ACTION: ActionItem = {
  label: { ar: "احجز موعدك", en: "Book a visit" },
  href: "#book",
  look: "solid",
};
export const WHATSAPP_ACTION: ActionItem = {
  label: { ar: "كلمنا على واتساب", en: "Chat on WhatsApp" },
  href: "whatsapp:مرحبًا، أريد الاستفسار عن موعد.",
  look: "outline",
};

// ─── Review sources ────────────────────────────────────────────────────────────

const GoogleIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={cn("fill-current", className)}>
    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.19-1.79 4.13-1.15 1.15-2.93 2.4-6.05 2.4-4.83 0-8.6-3.89-8.6-8.72s3.77-8.72 8.6-8.72c2.6 0 4.51 1.03 5.91 2.35l2.31-2.31C18.75 1.44 16.13 0 12.48 0 5.87 0 .31 5.39.31 12s5.56 12 12.17 12c3.57 0 6.27-1.17 8.37-3.36 2.16-2.16 2.84-5.21 2.84-7.67 0-.76-.05-1.47-.17-2.05H12.48z" />
  </svg>
);

export const SOURCES: Record<
  ReviewSource,
  { label: L10n; Icon: (props: { className?: string }) => ReactNode }
> = {
  google: { label: { ar: "جوجل", en: "Google" }, Icon: GoogleIcon },
  facebook: {
    label: { ar: "فيسبوك", en: "Facebook" },
    Icon: (p) => <Facebook aria-hidden {...p} />,
  },
  instagram: {
    label: { ar: "إنستجرام", en: "Instagram" },
    Icon: (p) => <Instagram aria-hidden {...p} />,
  },
  whatsapp: {
    label: { ar: "واتساب", en: "WhatsApp" },
    Icon: (p) => <MessageCircle aria-hidden {...p} />,
  },
  direct: {
    label: { ar: "كتبه المريض للعيادة", en: "Written to the clinic" },
    Icon: (p) => <UserRound aria-hidden {...p} />,
  },
};

/** "٤٫٨ من ٣١٢ تقييمًا على جوجل", linked to the platform when it is public. */
export function RatingLine({ rating, className }: { rating: SiteRating; className?: string }) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const { Icon, label } = SOURCES[rating.source];
  const average = new Intl.NumberFormat(ar ? "ar-EG" : "en-US", {
    minimumFractionDigits: 1,
  }).format(rating.average);
  const count = formatNumber(rating.count, locale);
  const content = (
    <>
      <Icon className="size-6 shrink-0 text-brand-ink" />
      <span className="site-heading text-[length:var(--step-2)] tabular-nums text-heading">
        {average}
      </span>
      <span className="text-[length:var(--step-sm)] leading-snug">
        {ar ? `متوسط ${count} تقييم` : `Average of ${count} reviews`}
        <br />
        {ar ? `على ${t(label, locale)}` : `on ${t(label, locale)}`}
      </span>
    </>
  );
  const box = cn("inline-flex items-center gap-3", className);
  return rating.url ? (
    <a href={rating.url} className={cn(box, "hover:underline hover:underline-offset-4")}>
      {content}
    </a>
  ) : (
    <span className={box}>{content}</span>
  );
}

// ─── Parts of a hero or an intro: ordered, hidden or shown ─────────────────────

export interface PartsConfig {
  parts: string[];
  badge: L10n;
  heading: L10n;
  text: L10n;
  actions: ActionItem[];
  chips: ListItem[];
  stats: ListItem[];
  headingSize: "medium" | "large" | "huge";
  headingGradient: boolean;
  background: Background;
  accentColor: string | null;
  maxWidth: number;
  paddingY: number;
  radius: number;
}

export const PARTS = [
  { value: "badge", label: "سطر صغير أعلى العنوان" },
  { value: "heading", label: "العنوان" },
  { value: "text", label: "النص" },
  { value: "actions", label: "الأزرار" },
  { value: "rating", label: "التقييم العام" },
  { value: "chips", label: "نقاط قصيرة" },
  { value: "stats", label: "أرقام" },
];

export const PARTS_DEFAULTS: PartsConfig = {
  parts: ["heading", "text", "actions", "rating"],
  badge: { ar: "", en: "" },
  heading: { ar: "", en: "" },
  text: { ar: "", en: "" },
  actions: [BOOK_ACTION, WHATSAPP_ACTION],
  chips: [
    { label: { ar: "مواعيد في نفس اليوم", en: "Same-day visits" } },
    { label: { ar: "أسعار مكتوبة", en: "Written prices" } },
    { label: { ar: "متابعة على واتساب", en: "WhatsApp follow-up" } },
  ],
  stats: [
    { value: { ar: "+١٢", en: "12+" }, label: { ar: "سنة خبرة", en: "years of experience" } },
    { value: { ar: "٣", en: "3" }, label: { ar: "فروع", en: "branches" } },
    { value: { ar: "+٢٠٬٠٠٠", en: "20,000+" }, label: { ar: "زيارة", en: "visits" } },
  ],
  headingSize: "large",
  headingGradient: false,
  background: { type: "tone", tone: "page" },
  accentColor: null,
  maxWidth: 1240,
  paddingY: 72,
  radius: 20,
};

export const STAT_FIELDS = [
  { key: "value", label: "الرقم" },
  { key: "label", label: "الوصف" },
];

const PART_FIELDS: FieldOf<PartsConfig>[] = [
  {
    type: "parts",
    key: "parts",
    label: "العناصر وترتيبها",
    description: "رتّب العناصر أو أخفِ أيًا منها.",
    group: "content",
    options: PARTS,
  },
  { type: "text", key: "heading", label: "العنوان", group: "content", multiline: true },
  { type: "text", key: "text", label: "النص", group: "content", multiline: true },
  { type: "text", key: "badge", label: "سطر صغير أعلى العنوان", group: "content" },
  { type: "actions", key: "actions", label: "الأزرار", group: "content", max: 4 },
  {
    type: "items",
    key: "chips",
    label: "نقاط قصيرة",
    group: "content",
    max: 6,
    itemFields: [{ key: "label", label: "النص" }],
  },
  {
    type: "items",
    key: "stats",
    label: "الأرقام",
    description: "اكتب أرقامًا حقيقية يمكن للعيادة إثباتها. تعدّ تصاعديًا عند ظهورها.",
    group: "content",
    max: 6,
    itemFields: STAT_FIELDS,
  },
  {
    type: "select",
    key: "headingSize",
    label: "مقاس العنوان",
    group: "style",
    options: [
      { value: "medium", label: "متوسط" },
      { value: "large", label: "كبير" },
      { value: "huge", label: "ضخم" },
    ],
  },
  { type: "boolean", key: "headingGradient", label: "تلوين العنوان بالتدرج", group: "style" },
  { type: "background", key: "background", label: "الخلفية", group: "style" },
  {
    type: "color",
    key: "accentColor",
    label: "لون هذا القسم",
    description: "يغيّر الأزرار والعلامات داخل القسم فقط.",
    group: "style",
  },
];

export const partsFields = <C extends PartsConfig>(own: FieldOf<C>[]) =>
  [...PART_FIELDS, ...own, ...SIZE_FIELDS] as FieldOf<C>[];

const HEADING_SIZE = {
  medium: "text-[length:var(--step-5)]",
  large: "text-[length:var(--step-6)]",
  huge: "text-[length:calc(var(--step-6)*1.28)]",
};

export function Parts({
  config: c,
  data,
  level = "h1",
  centered = false,
  className,
  children,
}: {
  config: PartsConfig;
  data: SiteData;
  level?: "h1" | "h2";
  centered?: boolean;
  className?: string;
  /** Extra content after the ordered parts. */
  children?: ReactNode;
}) {
  const { locale } = useSite();
  const Heading = level;
  const piece: Record<string, () => ReactNode> = {
    badge: () =>
      t(c.badge, locale) && (
        <p className="text-[length:var(--step-1)] font-bold text-brand-ink">{t(c.badge, locale)}</p>
      ),
    heading: () =>
      t(c.heading, locale) && (
        <Heading
          className={cn(
            "site-heading whitespace-pre-line",
            HEADING_SIZE[c.headingSize],
            c.headingGradient ? "site-heading-gradient" : "text-heading"
          )}
        >
          {t(c.heading, locale)}
        </Heading>
      ),
    text: () =>
      t(c.text, locale) && (
        <p className="max-w-xl whitespace-pre-line text-[length:var(--step-1)]">
          {t(c.text, locale)}
        </p>
      ),
    actions: () => (
      <Actions
        items={c.actions}
        radius={c.radius}
        size="lg"
        className={cn("pt-2", centered && "justify-center")}
      />
    ),
    rating: () => data.ratings[0] && <RatingLine rating={data.ratings[0]} />,
    chips: () =>
      c.chips.length > 0 && (
        <ul className={cn("flex flex-wrap gap-x-6 gap-y-2", centered && "justify-center")}>
          {c.chips.map((chip, i) => (
            <li key={i} className="flex items-center gap-2">
              <Check aria-hidden className="size-4 shrink-0 text-brand-ink" />
              {t(chip.label, locale)}
            </li>
          ))}
        </ul>
      ),
    stats: () =>
      c.stats.length > 0 && (
        <StatRow items={c.stats} className={cn("pt-2", centered && "justify-center")} />
      ),
  };
  return (
    <div className={cn("flex flex-col gap-6", centered && "items-center text-center", className)}>
      {c.parts.map((key, i) => {
        const content = piece[key]?.();
        return content ? (
          <div key={key} className="site-rise" style={rise(i)}>
            {content}
          </div>
        ) : null;
      })}
      {children}
    </div>
  );
}

/** Two or more numbers side by side, counting up. */
export function StatRow({ items, className }: { items: ListItem[]; className?: string }) {
  const { locale } = useSite();
  return (
    <dl className={cn("flex flex-wrap gap-x-10 gap-y-5", className)}>
      {items.map((s, i) => (
        <div key={i} className="flex flex-col-reverse">
          <dt className="text-[length:var(--step-sm)] text-muted-foreground">
            {t(s.label, locale)}
          </dt>
          <dd className="site-heading text-[length:var(--step-4)] text-heading">
            <CountUp text={t(s.value, locale)} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

// ─── Before / after ────────────────────────────────────────────────────────────

export type CompareMode = "drag" | "side" | "tap";

export const COMPARE_MODES = [
  { value: "drag", label: "سحب الخط" },
  { value: "side", label: "الصورتان متجاورتان" },
  { value: "tap", label: "زر يبدّل بينهما" },
];

export function Compare({
  before,
  after,
  title,
  radius,
  mode = "drag",
  ratio = "4 / 3",
}: {
  before: string;
  after: string;
  title: string;
  radius: number;
  mode?: CompareMode;
  ratio?: string;
}) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const [at, setAt] = useState(50);
  const words = { before: ar ? "قبل" : "Before", after: ar ? "بعد" : "After" };
  const label =
    "pointer-events-none absolute bottom-3 bg-surface px-3 py-1 text-[length:var(--step-sm)] font-bold text-heading";
  const round = { borderRadius: radius / 2 };

  if (mode === "side")
    return (
      <div
        className="grid grid-cols-2 gap-1 overflow-hidden"
        style={{ borderRadius: radius, aspectRatio: ratio }}
      >
        {[
          { src: before, word: words.before },
          { src: after, word: words.after },
        ].map(({ src, word }) => (
          <div key={word} className="relative min-h-0">
            <Photo src={src} alt={`${word}: ${title}`} className="absolute inset-0" />
            <span className={cn(label, "start-3")} style={round}>
              {word}
            </span>
          </div>
        ))}
      </div>
    );

  if (mode === "tap") {
    const showAfter = at > 50;
    return (
      <div
        className="relative overflow-hidden"
        style={{ borderRadius: radius, aspectRatio: ratio }}
      >
        <Photo src={before} alt={`${words.before}: ${title}`} className="absolute inset-0" />
        <Photo
          src={after}
          alt=""
          className={cn(
            "absolute inset-0 transition-opacity [transition-duration:var(--motion-slow)]",
            !showAfter && "opacity-0"
          )}
        />
        <div className="absolute bottom-3 start-3 flex bg-surface p-1" style={round}>
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={showAfter === value}
              onClick={() => setAt(value ? 100 : 0)}
              className={cn(
                "min-h-9 px-4 font-bold",
                showAfter === value ? "bg-primary text-primary-foreground" : "text-heading"
              )}
              style={{ borderRadius: radius / 3 }}
            >
              {value ? words.after : words.before}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    // "Before" starts where reading starts, so the wipe follows the text direction.
    <div
      className="relative isolate select-none overflow-hidden focus-within:outline focus-within:outline-2 focus-within:outline-offset-4"
      style={{ borderRadius: radius, aspectRatio: ratio }}
    >
      <Photo src={after} className="absolute inset-0" />
      <div
        className="absolute inset-0"
        style={{ clipPath: ar ? `inset(0 0 0 ${100 - at}%)` : `inset(0 ${100 - at}% 0 0)` }}
      >
        <Photo src={before} />
      </div>
      <span className={cn(label, "start-3")} style={round}>
        {words.before}
      </span>
      <span className={cn(label, "end-3")} style={round}>
        {words.after}
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-surface"
        style={{ insetInlineStart: `calc(${at}% - 1px)` }}
      >
        <span className="absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-heading shadow-lg">
          <ChevronsLeftRight className="size-5" />
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={at}
        onChange={(e) => setAt(Number(e.target.value))}
        aria-label={ar ? `قارن قبل وبعد: ${title}` : `Compare before and after: ${title}`}
        className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
      />
    </div>
  );
}

// ─── Pictures and video ────────────────────────────────────────────────────────

/** A photo, or the specialty's icon on the brand gradient when there is none. */
export function Picture({
  src,
  icon,
  className,
  style,
}: {
  src: string | null;
  icon: string;
  className?: string;
  style?: CSSProperties;
}) {
  const tone = useBackground({ type: "tone", tone: "gradient-brand" });
  const Icon = specialtyIcon(icon);
  if (src) return <Photo src={src} position="50% 25%" className={className} />;
  return (
    <div
      aria-hidden
      data-tone={tone["data-tone"]}
      className={cn("flex size-full items-center justify-center", className)}
      style={style}
    >
      <Icon className="size-1/3 max-h-24 opacity-60" strokeWidth={1.25} />
    </div>
  );
}

export const serviceImage = (data: SiteData, s: SiteService) =>
  s.imageUrl ?? specialtyOf(data, s.specialtyId)?.imageUrl ?? null;

/** Plays silently and for ever behind content; a still photo when nothing may move. */
export function BackdropVideo({ src, poster }: { src: string | null; poster: string | null }) {
  const calm = useCalm();
  const cls = "absolute inset-0 size-full object-cover";
  if (src && !calm)
    return (
      <video
        key={src}
        aria-hidden
        autoPlay
        muted
        loop
        playsInline
        poster={poster ?? undefined}
        src={src}
        className={cls}
      />
    );
  return poster ? <Photo src={poster} className="absolute inset-0" /> : null;
}

/** A video with sound and controls, opened by its picture. */
export function VideoCard({
  video,
  poster,
  title,
  radius,
  ratio = "16 / 9",
}: {
  video: string | null;
  poster: string | null;
  title: string;
  radius: number;
  ratio?: string;
}) {
  const { locale } = useSite();
  const [open, setOpen] = useState(false);
  if (!video && !poster) return null;
  return (
    <>
      <button
        type="button"
        disabled={!video}
        onClick={() => setOpen(true)}
        aria-label={`${locale === "ar" ? "تشغيل" : "Play"}: ${title}`}
        className="group relative block w-full overflow-hidden bg-secondary"
        style={{ borderRadius: radius, aspectRatio: ratio }}
      >
        {poster ? (
          <Photo src={poster} className="absolute inset-0" />
        ) : (
          video && (
            <video
              src={video}
              muted
              playsInline
              preload="metadata"
              aria-hidden
              className="absolute inset-0 size-full object-cover"
            />
          )
        )}
        {video && <PlayMark />}
      </button>
      <Lightbox open={open} onClose={() => setOpen(false)} title={title}>
        {video && (
          <video src={video} controls autoPlay playsInline className="max-h-[75vh] max-w-full" />
        )}
      </Lightbox>
    </>
  );
}

export const PlayMark = () => (
  <span
    aria-hidden
    className="absolute left-1/2 top-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-heading shadow-lg transition-transform [transition-duration:var(--motion-fast)] group-hover:scale-110"
  >
    <Play className="size-6 translate-x-px fill-current" />
  </span>
);
