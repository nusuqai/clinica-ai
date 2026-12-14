import { z } from "zod";
import {
  dataSource,
  lText,
  siteButton,
  siteImage,
  type LText,
  type SectionType,
  type SiteSection,
} from "./schema";

// The section catalog: for every section type, the shape of its content, its
// variants, which clinic kinds may use it, and the list of fields the editor
// shows for it. Pure data — the renderers live in components/site/sections.

export type SiteClinicKind = "CENTER" | "SOLO_DOCTOR";

/** A clinic record type a dynamic section can list. */
export type SourceEntity =
  "services" | "packages" | "doctors" | "branches" | "faqs" | "testimonials";

export type FieldSpec = {
  key: string;
  label: string;
  hint?: string;
  /** Only shown when another field of the same section has this value. */
  showWhen?: { key: string; equals: string | boolean };
} & (
  | { kind: "text"; long?: boolean }
  | { kind: "plain" }
  | { kind: "image" }
  | { kind: "buttons"; max: number }
  | { kind: "toggle" }
  | { kind: "select"; options: { value: string; label: string }[] }
  | { kind: "source"; entity: SourceEntity }
  | { kind: "list"; itemLabel: string; max: number; fields: FieldSpec[] }
);

export interface SectionDef<S extends z.ZodType = z.ZodType> {
  type: SectionType;
  /** Editor label and one-line description (the platform console is Arabic). */
  label: string;
  description: string;
  kinds: readonly SiteClinicKind[];
  /** Cannot be removed or hidden (booking). */
  required?: boolean;
  /** At most one per page. */
  single?: boolean;
  variants: readonly { key: string; label: string; note: string }[];
  schema: S;
  fields: FieldSpec[];
  /** Default label in the header navigation. */
  nav?: LText;
}

const BOTH = ["CENTER", "SOLO_DOCTOR"] as const;

const TITLE: FieldSpec = { kind: "text", key: "title", label: "العنوان" };
const TEXT: FieldSpec = { kind: "text", key: "text", label: "النص", long: true };

const contentSelect = (clinicLabel: string): FieldSpec => ({
  kind: "select",
  key: "content",
  label: "مصدر المحتوى",
  options: [
    { value: "clinic", label: clinicLabel },
    { value: "custom", label: "محتوى مكتوب يدوياً" },
  ],
});

// ─── Props per section type ───────────────────────────────────────────────────
// Every field has a default, so `schema.parse({})` is a valid empty section.

const hero = z.object({
  /** Small line above the headline. Optional; most templates leave it empty. */
  kicker: lText,
  title: lText,
  text: lText,
  buttons: z.array(siteButton).max(3).default([]),
  image: siteImage.nullable().default(null),
  /** Short facts set beside the headline ("6 فروع", "منذ 2009"). */
  facts: z
    .array(z.object({ value: lText, label: lText }))
    .max(4)
    .default([]),
});

const about = z.object({
  title: lText,
  text: lText,
  /** Solo clinics: use the doctor's own bio when `text` is empty. */
  useDoctorBio: z.boolean().default(true),
  image: siteImage.nullable().default(null),
  points: z
    .array(z.object({ title: lText, text: lText }))
    .max(6)
    .default([]),
});

const credentials = z.object({
  title: lText,
  text: lText,
  /** doctor → the doctor's qualifications and expertise areas, one per line. */
  content: z.enum(["clinic", "custom"]).default("clinic"),
  items: z
    .array(z.object({ title: lText, note: lText }))
    .max(16)
    .default([]),
});

const services = z.object({
  title: lText,
  text: lText,
  content: z.enum(["clinic", "custom"]).default("clinic"),
  source: dataSource,
  showBook: z.boolean().default(true),
  items: z
    .array(
      z.object({
        title: lText,
        text: lText,
        price: lText,
        image: siteImage.nullable().default(null),
      })
    )
    .max(40)
    .default([]),
});

const packages = z.object({ title: lText, text: lText, source: dataSource });

const offers = z.object({ title: lText, text: lText, source: dataSource });

const doctors = z.object({
  title: lText,
  text: lText,
  source: dataSource,
  /** Specialty filter above the list (center clinics with several specialties). */
  filter: z.boolean().default(true),
});

const specialties = z.object({ title: lText, text: lText });

const stats = z.object({
  title: lText,
  /** clinic → counted from the clinic's data (doctors, branches, services, visits). */
  content: z.enum(["clinic", "custom"]).default("clinic"),
  items: z
    .array(z.object({ value: z.string().max(24).default(""), label: lText }))
    .max(6)
    .default([]),
});

const testimonials = z.object({
  title: lText,
  text: lText,
  content: z.enum(["clinic", "custom"]).default("clinic"),
  source: dataSource,
  items: z
    .array(z.object({ name: z.string().max(80).default(""), note: lText, quote: lText }))
    .max(20)
    .default([]),
});

const faq = z.object({
  title: lText,
  text: lText,
  content: z.enum(["clinic", "custom"]).default("clinic"),
  source: dataSource,
  items: z
    .array(z.object({ q: lText, a: lText }))
    .max(40)
    .default([]),
});

const branches = z.object({
  title: lText,
  text: lText,
  source: dataSource,
  showHours: z.boolean().default(true),
});

const booking = z.object({ title: lText, text: lText });

const cta = z.object({
  title: lText,
  text: lText,
  buttons: z.array(siteButton).max(3).default([]),
});

export const SECTION_SCHEMAS = {
  hero,
  about,
  credentials,
  services,
  packages,
  offers,
  doctors,
  specialties,
  stats,
  testimonials,
  faq,
  branches,
  booking,
  cta,
} satisfies Record<SectionType, z.ZodType>;

export type SectionProps<T extends SectionType> = z.infer<(typeof SECTION_SCHEMAS)[T]>;

// ─── Catalog ──────────────────────────────────────────────────────────────────

export const SECTIONS: { [T in SectionType]: SectionDef<(typeof SECTION_SCHEMAS)[T]> } = {
  hero: {
    type: "hero",
    label: "الواجهة",
    description: "أول ما يراه الزائر: العنوان الرئيسي وأزرار الحجز.",
    kinds: BOTH,
    single: true,
    variants: [
      { key: "index", label: "فهرس", note: "عنوان كبير بجواره قائمة أقسام الخدمات" },
      { key: "directory", label: "دليل", note: "عنوان مع لوحة للوصول السريع للتخصصات والفروع" },
      { key: "portrait", label: "بورتريه", note: "صورة الطبيب واسمه في الصدارة" },
      { key: "slip", label: "بطاقة موعد", note: "بطاقة بمواعيد العمل والعنوان بجوار العنوان" },
    ],
    schema: hero,
    fields: [
      { kind: "text", key: "kicker", label: "سطر صغير فوق العنوان", hint: "اختياري" },
      TITLE,
      TEXT,
      { kind: "buttons", key: "buttons", label: "الأزرار", max: 3 },
      { kind: "image", key: "image", label: "الصورة" },
      {
        kind: "list",
        key: "facts",
        label: "حقائق مختصرة",
        itemLabel: "حقيقة",
        max: 4,
        fields: [
          { kind: "text", key: "value", label: "القيمة" },
          { kind: "text", key: "label", label: "الوصف" },
        ],
      },
    ],
  },
  about: {
    type: "about",
    label: "عن العيادة",
    description: "تعريف بالعيادة أو بالطبيب.",
    kinds: BOTH,
    nav: { ar: "من نحن", en: "About" },
    variants: [
      { key: "statement", label: "بيان", note: "فقرة بخط كبير تتبعها النقاط" },
      { key: "split", label: "صورة ونص", note: "صورة في جانب والنص والنقاط في الجانب الآخر" },
    ],
    schema: about,
    fields: [
      TITLE,
      TEXT,
      {
        kind: "toggle",
        key: "useDoctorBio",
        label: "استخدام نبذة الطبيب عند ترك النص فارغاً",
        hint: "لعيادات الطبيب الواحد",
      },
      { kind: "image", key: "image", label: "الصورة" },
      {
        kind: "list",
        key: "points",
        label: "النقاط",
        itemLabel: "نقطة",
        max: 6,
        fields: [
          { kind: "text", key: "title", label: "العنوان" },
          { kind: "text", key: "text", label: "النص", long: true },
        ],
      },
    ],
  },
  credentials: {
    type: "credentials",
    label: "المؤهلات والخبرات",
    description: "مؤهلات الطبيب ومجالات خبرته.",
    kinds: ["SOLO_DOCTOR"],
    nav: { ar: "المؤهلات", en: "Credentials" },
    variants: [
      { key: "timeline", label: "تسلسل", note: "بنود متتالية على خط واحد" },
      { key: "columns", label: "أعمدة", note: "المؤهلات في عمود والخبرات في عمود" },
    ],
    schema: credentials,
    fields: [
      TITLE,
      TEXT,
      contentSelect("من بيانات الطبيب"),
      {
        kind: "list",
        key: "items",
        label: "البنود",
        itemLabel: "بند",
        max: 16,
        showWhen: { key: "content", equals: "custom" },
        fields: [
          { kind: "text", key: "title", label: "العنوان" },
          { kind: "text", key: "note", label: "تفصيل" },
        ],
      },
    ],
  },
  services: {
    type: "services",
    label: "الخدمات",
    description: "خدمات العيادة وأسعارها.",
    kinds: BOTH,
    nav: { ar: "الخدمات", en: "Services" },
    variants: [
      { key: "ledger", label: "قائمة", note: "صفوف مرتبة حسب القسم مع السعر" },
      { key: "cards", label: "بطاقات", note: "بطاقة لكل خدمة مع صورة إن وجدت" },
      { key: "tabs", label: "تبويبات", note: "تبويب لكل قسم وتحته خدماته" },
    ],
    schema: services,
    fields: [
      TITLE,
      TEXT,
      contentSelect("من خدمات العيادة"),
      {
        kind: "source",
        key: "source",
        label: "الخدمات المعروضة",
        entity: "services",
        showWhen: { key: "content", equals: "clinic" },
      },
      { kind: "toggle", key: "showBook", label: "إظهار زر الحجز بجوار الخدمة" },
      {
        kind: "list",
        key: "items",
        label: "الخدمات",
        itemLabel: "خدمة",
        max: 40,
        showWhen: { key: "content", equals: "custom" },
        fields: [
          { kind: "text", key: "title", label: "الاسم" },
          { kind: "text", key: "text", label: "الوصف", long: true },
          { kind: "text", key: "price", label: "السعر" },
          { kind: "image", key: "image", label: "الصورة" },
        ],
      },
    ],
  },
  packages: {
    type: "packages",
    label: "الباقات",
    description: "باقات العيادة المتاحة للشراء.",
    kinds: BOTH,
    nav: { ar: "الباقات", en: "Packages" },
    variants: [
      { key: "tiers", label: "أعمدة", note: "الباقات جنباً إلى جنب للمقارنة" },
      { key: "rows", label: "صفوف", note: "صف لكل باقة بمحتواها وسعرها" },
    ],
    schema: packages,
    fields: [TITLE, TEXT, { kind: "source", key: "source", label: "الباقات", entity: "packages" }],
  },
  offers: {
    type: "offers",
    label: "العروض",
    description: "الخدمات التي عليها عرض سارٍ الآن.",
    kinds: BOTH,
    nav: { ar: "العروض", en: "Offers" },
    variants: [
      { key: "tickets", label: "قسائم", note: "قسيمة لكل عرض بالسعر قبل وبعد" },
      { key: "band", label: "شريط", note: "شريط أفقي يمر على العروض" },
    ],
    schema: offers,
    fields: [
      TITLE,
      TEXT,
      { kind: "source", key: "source", label: "الخدمات المعروضة", entity: "services" },
    ],
  },
  doctors: {
    type: "doctors",
    label: "الأطباء",
    description: "فريق العيادة مع إمكانية الحجز مع كل طبيب.",
    kinds: ["CENTER"],
    nav: { ar: "الأطباء", en: "Doctors" },
    variants: [
      { key: "grid", label: "شبكة", note: "بطاقة لكل طبيب بصورته وتخصصه" },
      { key: "roster", label: "قائمة", note: "قائمة مضغوطة مرتبة حسب التخصص" },
    ],
    schema: doctors,
    fields: [
      TITLE,
      TEXT,
      { kind: "source", key: "source", label: "الأطباء", entity: "doctors" },
      { kind: "toggle", key: "filter", label: "إظهار التصفية حسب التخصص" },
    ],
  },
  specialties: {
    type: "specialties",
    label: "التخصصات",
    description: "تخصصات المركز وعدد الأطباء في كل منها.",
    kinds: ["CENTER"],
    variants: [
      { key: "board", label: "لوحة", note: "لوحة إرشادية بالتخصصات" },
      { key: "chips", label: "وسوم", note: "صف من الوسوم" },
    ],
    schema: specialties,
    fields: [TITLE, TEXT],
  },
  stats: {
    type: "stats",
    label: "الأرقام",
    description: "أرقام عن العيادة: الأطباء، الفروع، الزيارات.",
    kinds: BOTH,
    variants: [
      { key: "strip", label: "شريط", note: "سطر واحد من الأرقام" },
      { key: "figures", label: "أرقام كبيرة", note: "أرقام كبيرة كل منها في خانة" },
    ],
    schema: stats,
    fields: [
      TITLE,
      contentSelect("محسوبة من بيانات العيادة"),
      {
        kind: "list",
        key: "items",
        label: "الأرقام",
        itemLabel: "رقم",
        max: 6,
        showWhen: { key: "content", equals: "custom" },
        fields: [
          { kind: "plain", key: "value", label: "الرقم" },
          { kind: "text", key: "label", label: "الوصف" },
        ],
      },
    ],
  },
  testimonials: {
    type: "testimonials",
    label: "آراء المرضى",
    description: "ما يقوله المرضى عن العيادة.",
    kinds: BOTH,
    nav: { ar: "آراء المرضى", en: "Reviews" },
    variants: [
      { key: "quotes", label: "اقتباسات", note: "اقتباس كبير وبجواره البقية" },
      { key: "wall", label: "جدار", note: "أعمدة من البطاقات بأطوال مختلفة" },
    ],
    schema: testimonials,
    fields: [
      TITLE,
      TEXT,
      contentSelect("من آراء العيادة المحفوظة"),
      {
        kind: "source",
        key: "source",
        label: "الآراء المعروضة",
        entity: "testimonials",
        showWhen: { key: "content", equals: "clinic" },
      },
      {
        kind: "list",
        key: "items",
        label: "الآراء",
        itemLabel: "رأي",
        max: 20,
        showWhen: { key: "content", equals: "custom" },
        fields: [
          { kind: "plain", key: "name", label: "الاسم" },
          { kind: "text", key: "note", label: "تعريف قصير" },
          { kind: "text", key: "quote", label: "الرأي", long: true },
        ],
      },
    ],
  },
  faq: {
    type: "faq",
    label: "الأسئلة الشائعة",
    description: "أسئلة المرضى المتكررة وإجاباتها.",
    kinds: BOTH,
    nav: { ar: "الأسئلة", en: "FAQ" },
    variants: [
      { key: "accordion", label: "قائمة منسدلة", note: "أسئلة تُفتح عند الضغط" },
      { key: "split", label: "عمودان", note: "العنوان في جانب والأسئلة في الجانب الآخر" },
    ],
    schema: faq,
    fields: [
      TITLE,
      TEXT,
      contentSelect("من أسئلة العيادة المحفوظة"),
      {
        kind: "source",
        key: "source",
        label: "الأسئلة المعروضة",
        entity: "faqs",
        showWhen: { key: "content", equals: "clinic" },
      },
      {
        kind: "list",
        key: "items",
        label: "الأسئلة",
        itemLabel: "سؤال",
        max: 40,
        showWhen: { key: "content", equals: "custom" },
        fields: [
          { kind: "text", key: "q", label: "السؤال" },
          { kind: "text", key: "a", label: "الإجابة", long: true },
        ],
      },
    ],
  },
  branches: {
    type: "branches",
    label: "الفروع والتواصل",
    description: "عناوين الفروع ومواعيد العمل وأرقام التواصل.",
    kinds: BOTH,
    nav: { ar: "الفروع", en: "Locations" },
    variants: [
      { key: "cards", label: "بطاقات", note: "بطاقة لكل فرع" },
      { key: "finder", label: "محدد الفرع", note: "قائمة بالفروع وتفاصيل الفرع المختار بجوارها" },
    ],
    schema: branches,
    fields: [
      TITLE,
      TEXT,
      { kind: "source", key: "source", label: "الفروع", entity: "branches" },
      { kind: "toggle", key: "showHours", label: "إظهار مواعيد العمل" },
    ],
  },
  booking: {
    type: "booking",
    label: "الحجز",
    description: "حجز الموعد مباشرة من الصفحة. قسم أساسي لا يُحذف.",
    kinds: BOTH,
    required: true,
    single: true,
    nav: { ar: "احجز", en: "Book" },
    variants: [{ key: "studio", label: "الحجز المباشر", note: "اختيار الطبيب والخدمة والموعد" }],
    schema: booking,
    fields: [TITLE, TEXT],
  },
  cta: {
    type: "cta",
    label: "دعوة للتواصل",
    description: "رسالة قصيرة مع أزرار الحجز أو واتساب.",
    kinds: BOTH,
    variants: [
      { key: "band", label: "شريط", note: "شريط بعرض الصفحة" },
      { key: "card", label: "بطاقة", note: "بطاقة داخل الصفحة" },
    ],
    schema: cta,
    fields: [TITLE, TEXT, { kind: "buttons", key: "buttons", label: "الأزرار", max: 3 }],
  },
};

/** A section's content, validated; an invalid or missing value becomes the empty default. */
export function sectionProps<T extends SectionType>(type: T, raw: unknown): SectionProps<T> {
  const schema = SECTION_SCHEMAS[type] as z.ZodType;
  const parsed = schema.safeParse(raw ?? {});
  return (parsed.success ? parsed.data : schema.parse({})) as SectionProps<T>;
}

/** The variant a section renders: its own when the type still has it, else the type's first. */
export function sectionVariant(section: Pick<SiteSection, "type" | "variant">): string {
  const def = SECTIONS[section.type];
  return def.variants.some((v) => v.key === section.variant)
    ? section.variant
    : def.variants[0].key;
}

export const sectionAllowed = (type: SectionType, kind: SiteClinicKind) =>
  SECTIONS[type].kinds.includes(kind);
