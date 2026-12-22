import { CONTACT_KEYS, type DataKey, type L10n, type SiteData, type SocialPlatform } from "./types";

/**
 * How each kind of clinic data is edited when a section brings its own. One
 * description per list; the editor draws itself from it.
 */

export type ListKey = Exclude<DataKey, "contact">;

type Base = { key: string; label: string; hint?: string };

/** The most photos an `images` field takes unless it says otherwise. */
export const IMAGES_MAX = 12;
export type RecordField = Base &
  (
    | {
        kind: "text";
        multiline?: boolean;
        /** Both languages empty = nothing. */ optional?: boolean;
      }
    /** Not translated: a phone, an address on the web. */
    | {
        kind: "plain";
        placeholder?: string;
        optional?: boolean;
        /** Written in the clinic's language, from right to left. */
        arabic?: boolean;
        multiline?: boolean;
        /** Must be an address on the web. */
        url?: boolean;
      }
    | { kind: "number"; min: number; max: number; optional?: boolean }
    | { kind: "date" }
    | { kind: "image"; required?: boolean }
    /** Several images in order; the first is the cover. */
    | { kind: "images"; max?: number }
    | { kind: "select"; options: { value: string; label: string }[] }
    /** One record, or several, of another list. */
    | { kind: "ref"; from: ListKey; emptyLabel?: string }
    | { kind: "refs"; from: ListKey }
    | { kind: "price" }
    /** One text per line. */
    | { kind: "lines" }
    | { kind: "rows"; noun: string; fields: RecordField[] }
  );

export interface RecordSchema {
  label: string;
  noun: string;
  fields: RecordField[];
  /** A new, empty record. */
  create: () => Record<string, unknown>;
}

const blank = (): L10n => ({ ar: "", en: "" });
const named = (ar: string, en: string): L10n => ({ ar, en });

const SOCIALS: { value: SocialPlatform; label: string }[] = [
  { value: "facebook", label: "فيسبوك" },
  { value: "instagram", label: "إنستجرام" },
  { value: "tiktok", label: "تيك توك" },
  { value: "youtube", label: "يوتيوب" },
];
const REVIEW_SOURCES = [
  { value: "google", label: "جوجل" },
  { value: "facebook", label: "فيسبوك" },
  { value: "instagram", label: "إنستجرام" },
  { value: "whatsapp", label: "واتساب" },
  { value: "direct", label: "كتبه للعيادة" },
];

export const RECORDS: Record<ListKey, RecordSchema> = {
  doctors: {
    label: "الأطباء",
    noun: "طبيب",
    create: () => ({
      name: named("د. ", "Dr. "),
      title: blank(),
      specialtyId: null,
      photoUrl: null,
      yearsOfExperience: null,
      expertise: blank(),
      bio: blank(),
      branchIds: [],
      nextSlot: null,
      nextSlotAt: null,
    }),
    fields: [
      { kind: "text", key: "name", label: "الاسم" },
      { kind: "text", key: "title", label: "اللقب (استشاري، أخصائي…)" },
      { kind: "image", key: "photoUrl", label: "الصورة" },
      { kind: "text", key: "expertise", label: "مجالات الخبرة" },
      { kind: "text", key: "bio", label: "نبذة", multiline: true },
      {
        kind: "number",
        key: "yearsOfExperience",
        label: "سنوات الخبرة",
        min: 0,
        max: 70,
        optional: true,
      },
      {
        kind: "ref",
        key: "specialtyId",
        label: "التخصص",
        from: "specialties",
        emptyLabel: "بلا تخصص",
      },
      { kind: "refs", key: "branchIds", label: "الفروع", from: "branches" },
      {
        kind: "text",
        key: "nextSlot",
        label: "أقرب موعد",
        hint: "نص ثابت لا يتغير وحده. اتركه فارغًا ليظهر «المواعيد بالاتصال».",
        optional: true,
      },
    ],
  },
  services: {
    label: "الخدمات",
    noun: "خدمة",
    create: () => ({
      specialtyId: "",
      name: named("خدمة جديدة", "New service"),
      description: blank(),
      price: null,
      durationMin: null,
      imageUrl: null,
      details: null,
    }),
    fields: [
      { kind: "text", key: "name", label: "الاسم" },
      { kind: "text", key: "description", label: "وصف قصير", multiline: true },
      {
        kind: "text",
        key: "details",
        label: "التفاصيل (اقرأ المزيد)",
        multiline: true,
        optional: true,
      },
      { kind: "price", key: "price", label: "السعر" },
      {
        kind: "number",
        key: "durationMin",
        label: "المدة بالدقائق",
        min: 5,
        max: 600,
        optional: true,
      },
      { kind: "image", key: "imageUrl", label: "الصورة" },
      { kind: "ref", key: "specialtyId", label: "التخصص", from: "specialties" },
    ],
  },
  specialties: {
    label: "التخصصات",
    noun: "تخصص",
    create: () => ({
      name: named("تخصص جديد", "New specialty"),
      description: blank(),
      icon: "stethoscope",
      concerns: [],
      imageUrl: null,
    }),
    fields: [
      { kind: "text", key: "name", label: "الاسم" },
      { kind: "text", key: "description", label: "وصف قصير", multiline: true },
      {
        kind: "select",
        key: "icon",
        label: "الرمز",
        options: [
          { value: "stethoscope", label: "سماعة" },
          { value: "smile", label: "أسنان" },
          { value: "sparkles", label: "جلدية وتجميل" },
          { value: "eye", label: "عيون" },
          { value: "baby", label: "أطفال" },
          { value: "bone", label: "عظام" },
          { value: "heart", label: "قلب" },
          { value: "ear", label: "أنف وأذن" },
        ],
      },
      { kind: "image", key: "imageUrl", label: "الصورة" },
      { kind: "lines", key: "concerns", label: "ما يشعر به المريض", hint: "شكوى في كل سطر." },
    ],
  },
  branches: {
    label: "الفروع",
    noun: "فرع",
    create: () => ({
      name: named("فرع جديد", "New branch"),
      address: blank(),
      phone: "",
      mapsUrl: "",
      images: [],
      hours: [],
    }),
    fields: [
      { kind: "text", key: "name", label: "الاسم" },
      { kind: "text", key: "address", label: "العنوان", multiline: true },
      { kind: "plain", key: "phone", label: "الهاتف", placeholder: "01000000000" },
      {
        kind: "plain",
        key: "mapsUrl",
        label: "رابط الخريطة",
        placeholder: "https://maps.google.com/…",
      },
      { kind: "images", key: "images", label: "الصور" },
      {
        kind: "rows",
        key: "hours",
        label: "مواعيد العمل",
        noun: "موعد",
        fields: [
          { kind: "text", key: "days", label: "الأيام" },
          { kind: "text", key: "time", label: "الساعات" },
        ],
      },
    ],
  },
  packages: {
    label: "الباقات",
    noun: "باقة",
    create: () => ({
      name: named("باقة جديدة", "New package"),
      description: blank(),
      price: 0,
      validityDays: 90,
      items: [],
    }),
    fields: [
      { kind: "text", key: "name", label: "الاسم" },
      { kind: "text", key: "description", label: "وصف قصير", multiline: true },
      { kind: "number", key: "price", label: "السعر بالجنيه", min: 0, max: 1_000_000 },
      { kind: "number", key: "validityDays", label: "مدة الصلاحية بالأيام", min: 1, max: 1500 },
      {
        kind: "rows",
        key: "items",
        label: "ما تحتويه",
        noun: "بند",
        fields: [
          { kind: "text", key: "name", label: "الخدمة" },
          { kind: "number", key: "quantity", label: "العدد", min: 1, max: 100_000 },
          {
            kind: "select",
            key: "unit",
            label: "يُحسب",
            options: [
              { value: "session", label: "بالجلسة" },
              { value: "unit", label: "بالوحدة (نبضات وغيرها)" },
            ],
          },
        ],
      },
    ],
  },
  offers: {
    label: "العروض",
    noun: "عرض",
    create: () => ({
      label: named("عرض جديد", "New offer"),
      details: blank(),
      badge: named("٢٠٪", "20%"),
      endsAt: null,
    }),
    fields: [
      { kind: "text", key: "label", label: "اسم العرض" },
      { kind: "text", key: "badge", label: "قيمة الخصم" },
      { kind: "text", key: "details", label: "الشروط", multiline: true },
      { kind: "date", key: "endsAt", label: "ينتهي في", hint: "اتركه فارغًا لعرض دائم." },
    ],
  },
  reviews: {
    label: "الآراء",
    noun: "رأي",
    create: () => ({
      author: blank(),
      text: blank(),
      rating: 5,
      about: null,
      source: "direct",
      url: null,
      photoUrl: null,
    }),
    fields: [
      {
        kind: "text",
        key: "text",
        label: "الرأي",
        multiline: true,
        hint: "انقل كلام مريض حقيقي وافق على نشره.",
      },
      { kind: "text", key: "author", label: "اسم المريض" },
      { kind: "number", key: "rating", label: "التقييم من ٥", min: 1, max: 5 },
      { kind: "select", key: "source", label: "مصدر الرأي", options: REVIEW_SOURCES },
      {
        kind: "plain",
        key: "url",
        label: "رابط الرأي الأصلي",
        placeholder: "https://…",
        optional: true,
      },
      { kind: "text", key: "about", label: "عن أي خدمة أو طبيب", optional: true },
      { kind: "image", key: "photoUrl", label: "صورة المريض" },
    ],
  },
  ratings: {
    label: "متوسط التقييم",
    noun: "متوسط",
    create: () => ({ source: "google", average: 5, count: 1, url: null }),
    fields: [
      { kind: "select", key: "source", label: "المنصة", options: REVIEW_SOURCES },
      { kind: "number", key: "average", label: "المتوسط", min: 1, max: 5 },
      { kind: "number", key: "count", label: "عدد التقييمات", min: 1, max: 100_000 },
      { kind: "plain", key: "url", label: "رابط الصفحة", placeholder: "https://…", optional: true },
    ],
  },
  faqs: {
    label: "الأسئلة",
    noun: "سؤال",
    create: () => ({ serviceId: null, question: blank(), answer: blank() }),
    fields: [
      { kind: "text", key: "question", label: "السؤال" },
      { kind: "text", key: "answer", label: "الإجابة", multiline: true },
      { kind: "ref", key: "serviceId", label: "عن خدمة", from: "services", emptyLabel: "سؤال عام" },
    ],
  },
  results: {
    label: "حالات قبل وبعد",
    noun: "حالة",
    create: () => ({
      title: named("حالة جديدة", "New case"),
      note: blank(),
      serviceId: null,
      beforeUrl: "/website-samples/smile-before.svg",
      afterUrl: "/website-samples/smile-after.svg",
    }),
    fields: [
      {
        kind: "text",
        key: "title",
        label: "اسم الحالة",
        hint: "لا تنشر صورة مريض إلا بموافقة مكتوبة منه.",
      },
      { kind: "text", key: "note", label: "سطر عنها" },
      { kind: "image", key: "beforeUrl", label: "قبل" },
      { kind: "image", key: "afterUrl", label: "بعد" },
      { kind: "ref", key: "serviceId", label: "الخدمة", from: "services", emptyLabel: "بلا خدمة" },
    ],
  },
};

export const CONTACT_FIELDS: RecordField[] = [
  { kind: "text", key: "name", label: "اسم العيادة" },
  { kind: "text", key: "tagline", label: "سطر تعريفي", multiline: true },
  { kind: "image", key: "logoUrl", label: "الشعار" },
  { kind: "plain", key: "phone", label: "الهاتف", placeholder: "01000000000", optional: true },
  {
    kind: "plain",
    key: "whatsapp",
    label: "واتساب",
    placeholder: "201000000000",
    hint: "مع كود الدولة، بدون +.",
    optional: true,
  },
  { kind: "plain", key: "email", label: "البريد", placeholder: "name@example.com", optional: true },
  {
    kind: "rows",
    key: "socials",
    label: "صفحات التواصل",
    noun: "صفحة",
    fields: [
      { kind: "select", key: "platform", label: "المنصة", options: SOCIALS },
      { kind: "plain", key: "url", label: "الرابط", placeholder: "https://…" },
    ],
  },
];

/** A row of a nested list, before anything is typed. */
export const emptyRow = (fields: RecordField[]) =>
  Object.fromEntries(
    fields.map((f) => [
      f.key,
      f.kind === "text"
        ? blank()
        : f.kind === "number"
          ? f.min
          : f.kind === "select"
            ? f.options[0].value
            : "",
    ])
  );

/** The clinic's current data as a first draft of a section's own. */
export function copyOf(uses: DataKey[], data: SiteData): Partial<SiteData> {
  const keys = uses.flatMap((k) => (k === "contact" ? [...CONTACT_KEYS] : [k]));
  return structuredClone(Object.fromEntries(keys.map((k) => [k, data[k]])));
}
