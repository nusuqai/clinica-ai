"use client";

import { useState, type ReactNode } from "react";
import type { ActionItem } from "@/lib/website/fields";
import { resolveHref } from "@/lib/website/links";
import { t, type L10n } from "@/lib/website/types";
import type { ImageView } from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { ALIGN_ROW } from "../align";
import { Marquee, Slider } from "../carousel";
import { Deck } from "../deck";
import { Frame } from "../frame";
import { defineDesign, type SectionProps } from "../define";
import { rise } from "../parts";
import { useSite, A } from "../site-root";
import { Actions } from "./kit";
import {
  PANEL_DEFAULTS,
  PANEL_FIELDS,
  Photo,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type PanelConfig,
  type SectionConfig,
} from "./shared";

interface Row {
  image: string | null;
  /** The same logo drawn for a dark background, where the site can be dark. */
  imageDark: string | null;
  title: L10n;
  text: L10n;
  note: L10n;
  link: string | null;
}

interface Config extends SectionConfig, PanelConfig {
  /** How the image sits in its frame, on each screen size. */
  imageView: ImageView;
  items: Row[];
  layout:
    | "logos"
    | "marquee"
    | "names"
    | "chips"
    | "cards"
    | "slider"
    | "deck"
    | "rows"
    | "table"
    | "showcase";
  imageFit: "logo" | "photo";
  columns: number;
  showTitle: boolean;
  seconds: number;
  titleLabel: L10n;
  textLabel: L10n;
  noteLabel: L10n;
  actions: ActionItem[];
}

const COLUMNS: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-2 md:grid-cols-3 lg:grid-cols-5",
  6: "grid-cols-2 md:grid-cols-3 lg:grid-cols-6",
};

/** A link when the row has one, otherwise plain. */
function Linked({
  href,
  className,
  children,
}: {
  href: string | null;
  className?: string;
  children: ReactNode;
}) {
  return href ? (
    <A href={href} className={className}>
      {children}
    </A>
  ) : (
    <div className={className}>{children}</div>
  );
}

/**
 * An item's picture. A logo with dark letters can have a copy for a dark
 * background: drawn alone in dark mode, and beside the first where the visitor's
 * mode decides (CSS shows the one that fits).
 */
function ItemPhoto({
  image,
  dark,
  className,
  ...rest
}: {
  image: string;
  dark: string | null;
  alt?: string;
  position?: string;
  className?: string;
}) {
  const { scheme } = useSite();
  if (!dark || scheme === "light") return <Photo src={image} className={className} {...rest} />;
  if (scheme === "dark") return <Photo src={dark} className={className} {...rest} />;
  return (
    <>
      <Photo src={image} className={cn(className, "site-light-only")} {...rest} />
      <Photo src={dark} className={cn(className, "site-dark-only")} {...rest} />
    </>
  );
}

function DataList({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const [picked, setPicked] = useState(0);
  const rows = c.items
    .map((x) => ({
      image: x.image,
      imageDark: x.imageDark,
      title: t(x.title, locale),
      text: t(x.text, locale),
      note: t(x.note, locale),
      href: x.link ? resolveHref(x.link, data) : null,
    }))
    .filter((x) => x.title || x.image);
  if (!rows.length) return null;
  type Shown = (typeof rows)[number];

  const heading = t(c.heading, locale);
  const logo = c.imageFit === "logo";
  const fit = logo ? "object-contain" : "object-cover";

  /** The logo, or the name in its place. */
  const mark = (x: Shown, size: string) =>
    x.image ? (
      <>
        <ItemPhoto
          image={x.image}
          dark={x.imageDark}
          alt={c.showTitle ? "" : x.title}
          className={cn("w-auto max-w-full", size, fit)}
        />
        {c.showTitle && x.title && <span className="font-bold text-heading">{x.title}</span>}
      </>
    ) : (
      <span className="site-heading text-[length:var(--step-1)] text-heading">{x.title}</span>
    );

  const note = (x: Shown) =>
    x.note && (
      <span className="w-fit shrink-0 rounded-full bg-secondary px-3 py-1 text-[length:var(--step-sm)] font-bold text-heading">
        {x.note}
      </span>
    );

  const card = (x: Shown) => (
    <Linked
      href={x.href}
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-[inherit] border border-border bg-surface",
        x.href && "transition-colors [transition-duration:var(--motion-fast)] hover:border-ring"
      )}
    >
      {x.image && (
        <Frame
          view={c.imageView}
          className={cn(
            "overflow-hidden bg-secondary",
            logo ? "flex h-36 items-center justify-center p-8" : "aspect-[4/3]"
          )}
        >
          <ItemPhoto image={x.image} dark={x.imageDark} position="50% 25%" className={fit} />
        </Frame>
      )}
      <div className="flex flex-1 flex-col gap-2 p-5 md:p-6">
        <h3 className="site-heading text-[length:var(--step-2)] text-heading">{x.title}</h3>
        {x.text && <p className="whitespace-pre-line">{x.text}</p>}
        {x.note && <div className="mt-auto flex pt-3">{note(x)}</div>}
      </div>
    </Linked>
  );
  const rounded = { borderRadius: c.radius };

  return (
    <Section id="data" config={c}>
      <SectionHead
        config={c}
        action={<Actions items={c.actions} radius={c.radius} className={ALIGN_ROW[c.align]} />}
      />

      {c.layout === "logos" && (
        // Cells share their borders, like a printed sheet.
        <ul
          className={cn(
            "site-rise grid overflow-hidden border border-border [&>li]:-mb-px [&>li]:-me-px [&>li]:border-b [&>li]:border-e [&>li]:border-border",
            c.columns < 4 && "grid-cols-2",
            COLUMNS[c.columns]
          )}
          style={{ ...rise(1), ...rounded }}
        >
          {rows.map((x, i) => (
            <li key={i}>
              <Linked
                href={x.href}
                className={cn(
                  "flex h-full min-h-32 flex-col items-center justify-center gap-3 p-4 text-center lg:min-h-40",
                  x.href && "hover:bg-secondary"
                )}
              >
                {mark(x, "h-12 lg:h-14")}
              </Linked>
            </li>
          ))}
        </ul>
      )}

      {c.layout === "marquee" && (
        <Marquee seconds={c.seconds} gap={56} label={heading}>
          {rows.map((x, i) => (
            <Linked
              key={i}
              href={x.href}
              className="flex h-20 items-center gap-3 whitespace-nowrap"
            >
              {mark(x, "h-12 shrink-0")}
            </Linked>
          ))}
        </Marquee>
      )}

      {c.layout === "names" && (
        <ul
          className={cn("site-rise flex flex-wrap gap-x-10 gap-y-3", ALIGN_ROW[c.align])}
          style={rise(1)}
        >
          {rows.map((x, i) => (
            <li key={i} className="site-heading text-[length:var(--step-3)] text-heading">
              <Linked href={x.href} className={cn(x.href && "hover:text-brand-ink")}>
                {x.title}
              </Linked>
            </li>
          ))}
        </ul>
      )}

      {c.layout === "chips" && (
        <ul className={cn("site-rise flex flex-wrap gap-3", ALIGN_ROW[c.align])} style={rise(1)}>
          {rows.map((x, i) => (
            <li key={i}>
              <Linked
                href={x.href}
                className={cn(
                  "flex min-h-14 items-center gap-3 rounded-full border border-border bg-surface py-2 pe-6 font-bold text-heading",
                  x.image ? "ps-2" : "ps-6",
                  x.href && "hover:border-ring"
                )}
              >
                {x.image && (
                  <span
                    className={cn(
                      "size-10 shrink-0 overflow-hidden rounded-full bg-secondary",
                      logo && "p-2"
                    )}
                  >
                    <ItemPhoto
                      image={x.image}
                      dark={x.imageDark}
                      position="50% 20%"
                      className={fit}
                    />
                  </span>
                )}
                {x.title}
              </Linked>
            </li>
          ))}
        </ul>
      )}

      {c.layout === "cards" && (
        <ul className={cn("grid gap-4 lg:gap-6", COLUMNS[c.columns])}>
          {rows.map((x, i) => (
            <li key={i} className="site-rise" style={{ ...rise(i), ...rounded }}>
              {card(x)}
            </li>
          ))}
        </ul>
      )}

      {c.layout === "slider" && (
        <Slider label={heading} itemWidth="min(78vw, 340px)">
          {rows.map((x, i) => (
            <div key={i} className="h-full" style={rounded}>
              {card(x)}
            </div>
          ))}
        </Slider>
      )}

      {c.layout === "deck" && (
        <Deck
          label={heading}
          radius={c.radius}
          panel={c.showPanel ? { image: c.panelImage, items: rows } : undefined}
        >
          {rows.map((x, i) => (
            <div key={i} className="h-full" style={rounded}>
              {card(x)}
            </div>
          ))}
        </Deck>
      )}

      {c.layout === "rows" && (
        <ul className="border-t border-border">
          {rows.map((x, i) => (
            <li key={i} className="site-rise border-b border-border" style={rise(i)}>
              <Linked
                href={x.href}
                className={cn(
                  "flex items-center gap-4 py-5 md:gap-7",
                  x.href && "hover:bg-secondary"
                )}
              >
                {x.image && (
                  <div
                    className={cn(
                      "size-16 shrink-0 overflow-hidden bg-secondary md:size-20",
                      logo && "p-3 md:p-4"
                    )}
                    style={{ borderRadius: c.radius * 0.8 }}
                  >
                    <ItemPhoto
                      image={x.image}
                      dark={x.imageDark}
                      position="50% 20%"
                      className={fit}
                    />
                  </div>
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-x-8 gap-y-2 md:flex-row md:items-center">
                  <h3 className="site-heading text-[length:var(--step-2)] text-heading md:w-2/5">
                    {x.title}
                  </h3>
                  {x.text && <p className="flex-1 whitespace-pre-line">{x.text}</p>}
                  {note(x)}
                </div>
              </Linked>
            </li>
          ))}
        </ul>
      )}

      {c.layout === "table" && <Table config={c} rows={rows} fit={fit} />}

      {c.layout === "showcase" && (
        <Showcase
          rows={rows}
          at={Math.min(picked, rows.length - 1)}
          onPick={setPicked}
          config={c}
        />
      )}
    </Section>
  );
}

interface RowProps {
  config: Config;
  rows: {
    image: string | null;
    imageDark: string | null;
    title: string;
    text: string;
    note: string;
    href: string | null;
  }[];
}

/** A real table on wide screens; each row becomes a block on a phone. */
function Table({ config: c, rows, fit }: RowProps & { fit: string }) {
  const { locale } = useSite();
  const columns = [
    { label: t(c.titleLabel, locale), used: true },
    { label: t(c.textLabel, locale), used: rows.some((x) => x.text) },
    { label: t(c.noteLabel, locale), used: rows.some((x) => x.note) },
  ];
  return (
    <div
      className="site-rise overflow-hidden border border-border bg-surface"
      style={{ ...rise(1), borderRadius: c.radius }}
    >
      <table className="w-full text-start max-md:block">
        <thead className="bg-secondary text-heading max-md:sr-only">
          <tr>
            {columns
              .filter((x) => x.used)
              .map((x, i) => (
                <th key={i} scope="col" className="px-6 py-4 text-start font-bold">
                  {x.label}
                </th>
              ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border max-md:block">
          {rows.map((x, i) => (
            <tr key={i} className="max-md:block max-md:space-y-1 max-md:px-5 max-md:py-4">
              <th
                scope="row"
                className="text-start font-bold text-heading max-md:block md:px-6 md:py-4"
              >
                <Linked
                  href={x.href}
                  className={cn("flex items-center gap-4", x.href && "hover:text-brand-ink")}
                >
                  {x.image && (
                    <span className="size-10 shrink-0 overflow-hidden">
                      <ItemPhoto image={x.image} dark={x.imageDark} className={fit} />
                    </span>
                  )}
                  {x.title}
                </Linked>
              </th>
              {columns[1].used && (
                <td className="whitespace-pre-line empty:hidden max-md:block md:px-6 md:py-4">
                  {x.text}
                </td>
              )}
              {columns[2].used && (
                <td className="font-bold text-brand-ink max-md:block md:px-6 md:py-4">{x.note}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A list of names beside one large picture, which follows the chosen name. */
function Showcase({
  config: c,
  rows,
  at,
  onPick,
}: RowProps & { at: number; onPick: (i: number) => void }) {
  const { locale } = useSite();
  const logo = c.imageFit === "logo";
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
      <div
        className="site-rise relative aspect-[4/3] overflow-hidden bg-secondary"
        style={{ borderRadius: c.radius * 1.4 }}
      >
        {rows.map((x, i) => (
          <div
            key={i}
            aria-hidden={i !== at || undefined}
            className={cn(
              "absolute inset-0 transition-opacity [transition-duration:var(--motion-slow)]",
              i !== at && "opacity-0",
              logo && "p-[18%]"
            )}
          >
            {x.image ? (
              <ItemPhoto
                image={x.image}
                dark={x.imageDark}
                alt={x.title}
                position="50% 25%"
                className={logo ? "object-contain" : undefined}
              />
            ) : (
              <p className="site-heading flex size-full items-center justify-center p-8 text-center text-[length:var(--step-4)] text-heading">
                {x.title}
              </p>
            )}
          </div>
        ))}
      </div>
      <ul className="border-t border-border">
        {rows.map((x, i) => {
          const open = i === at;
          return (
            <li key={i} className="border-b border-border">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => onPick(i)}
                className={cn(
                  "site-heading flex min-h-16 w-full items-center justify-between gap-4 py-3 text-start text-[length:var(--step-2)] transition-colors [transition-duration:var(--motion-fast)]",
                  open ? "text-heading" : "text-muted-foreground hover:text-heading"
                )}
              >
                {x.title}
                {x.note && (
                  <span className="shrink-0 text-[length:var(--step-sm)] text-brand-ink">
                    {x.note}
                  </span>
                )}
              </button>
              {open && (x.text || x.href) && (
                <div className="space-y-2 pb-5 duration-300 animate-in fade-in">
                  {x.text && <p className="whitespace-pre-line">{x.text}</p>}
                  {x.href && (
                    <A
                      href={x.href}
                      className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-4"
                    >
                      {locale === "ar" ? "اعرف أكثر" : "Learn more"}
                    </A>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const row = (
  image: string,
  title: [string, string],
  text: [string, string],
  note: [string, string] = ["", ""]
): Row => ({
  image,
  imageDark: null,
  title: { ar: title[0], en: title[1] },
  text: { ar: text[0], en: text[1] },
  note: { ar: note[0], en: note[1] },
  link: null,
});

const logoFile = (n: number) => `/website-samples/logo-${n}.svg`;

/** Two samples, so the picker shows this is not only for insurance. */
const INSURERS: Row[] = [
  row(
    logoFile(1),
    ["الوادي للتأمين", "Wadi Insurance"],
    ["الكشف والتحاليل وعلاج الأسنان", "Visits, lab tests and dental care"],
    ["موافقة فورية", "Instant approval"]
  ),
  row(
    logoFile(2),
    ["نقابة المهن", "Trades Syndicate"],
    ["الكشف والعلاج الطبيعي", "Visits and physiotherapy"],
    ["خصم ٣٠٪", "30% off"]
  ),
  row(
    logoFile(3),
    ["رعاية بلس", "Reaya Plus"],
    ["كل التخصصات ما عدا التجميل", "All specialties except cosmetic"],
    ["موافقة خلال يوم", "Approval in a day"]
  ),
  row(
    logoFile(4),
    ["الدلتا الطبية", "Delta Medical"],
    ["الكشف والمتابعة", "Visits and follow-ups"],
    ["موافقة فورية", "Instant approval"]
  ),
  row(
    logoFile(5),
    ["أمان كير", "Aman Care"],
    ["الأسنان والأطفال", "Dental and children"],
    ["موافقة خلال يوم", "Approval in a day"]
  ),
  row(
    logoFile(6),
    ["النيل للرعاية", "Nile Health"],
    ["الكشف والأشعة", "Visits and imaging"],
    ["خصم ٢٠٪", "20% off"]
  ),
];

const PLACE: Row[] = [
  row(
    "/landing/hero-suite.jpg",
    ["استقبال هادئ", "A calm reception"],
    [
      "أماكن انتظار قليلة لأن المواعيد لا تتداخل.",
      "Few waiting seats, because visits do not overlap.",
    ],
    ["كل الفروع", "All branches"]
  ),
  row(
    "/landing/doctor-female.jpg",
    ["وقت كافٍ للشرح", "Time to explain"],
    ["نصف ساعة لكل كشف، وخطة العلاج مكتوبة.", "Half an hour a visit, with a written plan."]
  ),
  row(
    "/landing/doctor-male.jpg",
    ["متابعة بعد الزيارة", "Follow-up after the visit"],
    ["نسأل عنك على واتساب بعد يومين.", "We check on you on WhatsApp after two days."],
    ["مجانًا", "Free"]
  ),
  row(
    "/landing/summary-bg.jpg",
    ["غرف علاج منفصلة", "Private treatment rooms"],
    ["كل غرفة لمريض واحد، وتُعقم بعده.", "One patient per room, sterilized after each."]
  ),
];

const PLACE_CONTENT: Partial<Config> = {
  heading: { ar: "ما ستجده عندنا", en: "What you will find here" },
  items: PLACE,
  imageFit: "photo",
  actions: [],
};

export const dataList = defineDesign<Config>({
  id: "data-list",
  name: "قائمة بيانات",
  description:
    "أي قائمة تكتبها العيادة بنفسها، ولكل سطر صورة وعنوان ونص وملاحظة ورابط: شركات التأمين، الأجهزة، الشهادات، الشركاء، المرافق. استخدمه عندما لا يوجد مكون خاص بهذه البيانات.",
  Component: DataList,
  defaults: {
    ...SECTION_DEFAULTS,
    imageView: {},
    ...PANEL_DEFAULTS,
    heading: { ar: "نتعامل مع تأمينك", en: "We work with your insurance" },
    paddingY: 80,
    items: INSURERS,
    layout: "logos",
    imageFit: "logo",
    columns: 3,
    showTitle: true,
    seconds: 40,
    titleLabel: { ar: "الشركة", en: "Company" },
    textLabel: { ar: "ما تغطيه", en: "What it covers" },
    noteLabel: { ar: "ملاحظة", en: "Note" },
    actions: [
      {
        label: { ar: "شركتك غير موجودة؟ اسألنا", en: "Not listed? Ask us" },
        href: "whatsapp:مرحبًا، هل تتعاملون مع شركة التأمين الخاصة بي؟",
        look: "outline",
      },
    ],
  },
  variants: [
    { id: "logos", name: "شعارات في جدول", config: {} },
    { id: "marquee", name: "شعارات متحركة", config: { layout: "marquee" } },
    { id: "table", name: "جدول بيانات", config: { layout: "table" } },
    { id: "rows", name: "سطور بصور", config: { layout: "rows" } },
    { id: "chips", name: "بطاقات صغيرة", config: { layout: "chips" } },
    { id: "names", name: "أسماء متتابعة", config: { layout: "names" } },
    { id: "cards", name: "كروت بصور", config: { ...PLACE_CONTENT, layout: "cards", columns: 4 } },
    { id: "slider", name: "سلايدر كروت", config: { ...PLACE_CONTENT, layout: "slider" } },
    { id: "deck", name: "كروت متراكبة", config: { ...PLACE_CONTENT, layout: "deck" } },
    {
      id: "showcase",
      name: "صورة كبيرة مع قائمة",
      config: { ...PLACE_CONTENT, layout: "showcase" },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "imageView",
      key: "imageView",
      label: "عرض صور البطاقات",
      description: "حجم إطار الصورة وملاءمتها ونقطة التركيز والتكبير، لكل مقاس شاشة.",
      group: "style",
    },
    {
      type: "items",
      key: "items",
      label: "البيانات",
      description: "كل ما عدا العنوان اختياري.",
      group: "content",
      max: 60,
      itemFields: [
        { key: "image", label: "الصورة أو الشعار", type: "image" },
        { key: "imageDark", label: "الشعار للوضع الداكن", type: "image" },
        { key: "title", label: "العنوان" },
        { key: "text", label: "النص", multiline: true },
        { key: "note", label: "ملاحظة قصيرة" },
        { key: "link", label: "الرابط", type: "link" },
      ],
    },
    { type: "actions", key: "actions", label: "الأزرار", group: "content", max: 2 },
    ...(["titleLabel", "textLabel", "noteLabel"] as const).map((key, i) => ({
      type: "text" as const,
      key,
      label: ["عنوان العمود الأول", "عنوان عمود النص", "عنوان عمود الملاحظة"][i],
      group: "content" as const,
      when: { key: "layout", in: ["table"] },
    })),
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "طريقة العرض",
      group: "layout",
      options: [
        { value: "logos", label: "شعارات في جدول" },
        { value: "marquee", label: "شعارات متحركة" },
        { value: "table", label: "جدول بيانات" },
        { value: "rows", label: "سطور بصور" },
        { value: "chips", label: "بطاقات صغيرة" },
        { value: "names", label: "أسماء متتابعة" },
        { value: "cards", label: "كروت بصور" },
        { value: "slider", label: "سلايدر كروت" },
        { value: "deck", label: "كروت متراكبة" },
        { value: "showcase", label: "صورة كبيرة مع قائمة" },
      ],
    },
    {
      type: "select",
      key: "imageFit",
      label: "نوع الصور",
      description: "الشعار يظهر كاملًا، والصورة تملأ مكانها.",
      group: "layout",
      options: [
        { value: "logo", label: "شعارات" },
        { value: "photo", label: "صور" },
      ],
    },
    {
      type: "number",
      key: "columns",
      label: "عدد الأعمدة",
      group: "layout",
      min: 2,
      max: 6,
      when: { key: "layout", in: ["logos", "cards"] },
    },
    {
      type: "boolean",
      key: "showTitle",
      label: "الاسم مع الشعار",
      group: "layout",
      when: { key: "layout", in: ["logos", "marquee"] },
    },
    {
      type: "number",
      key: "seconds",
      label: "مدة الدورة الواحدة",
      description: "رقم أكبر يعني حركة أبطأ.",
      group: "layout",
      min: 15,
      max: 120,
      step: 5,
      unit: "ث",
      when: { key: "layout", in: ["marquee"] },
    },
    ...PANEL_FIELDS,
  ]),
});
