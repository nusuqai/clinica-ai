import type { RecordField } from "./records";

/**
 * The public records of a clinic that only its website needs: what each screen
 * edits, and what the server accepts. Texts are in the clinic's own language,
 * so every value here is plain text, not a pair of languages.
 */
export type ContentKind =
  | "clinic"
  | "branches"
  | "doctors"
  | "services"
  | "specialties"
  | "categories"
  | "reviews"
  | "ratings"
  | "cases"
  | "faqs";

export interface ContentSchema {
  label: string;
  noun: string;
  hint: string;
  /** Rows are made and deleted here. Otherwise they come from the clinic's dashboard. */
  owned: boolean;
  /** The field that names a row in the list. */
  title: string;
  picture?: string;
  fields: RecordField[];
  create?: () => Record<string, unknown>;
}

const SOURCES = [
  { value: "GOOGLE", label: "جوجل" },
  { value: "FACEBOOK", label: "فيسبوك" },
  { value: "INSTAGRAM", label: "إنستجرام" },
  { value: "WHATSAPP", label: "واتساب" },
  { value: "DIRECT", label: "كتبه للعيادة" },
];
const ICONS = [
  { value: "stethoscope", label: "سماعة" },
  { value: "smile", label: "أسنان" },
  { value: "sparkles", label: "جلدية وتجميل" },
  { value: "eye", label: "عيون" },
  { value: "baby", label: "أطفال" },
  { value: "bone", label: "عظام" },
  { value: "heart", label: "قلب" },
  { value: "ear", label: "أنف وأذن" },
];
const SLUG: RecordField = {
  kind: "plain",
  key: "slug",
  label: "عنوان الصفحة",
  arabic: true,
  hint: "آخر جزء من رابط الصفحة. عند تغييره يبقى الرابط القديم يعمل ويفتح الجديد.",
};
const SERVICE: RecordField = {
  kind: "ref",
  key: "serviceId",
  label: "الخدمة",
  from: "services",
  emptyLabel: "بلا خدمة",
};
const DOCTOR: RecordField = {
  kind: "ref",
  key: "doctorId",
  label: "الطبيب",
  from: "doctors",
  emptyLabel: "بلا طبيب",
};

export const CONTENT: Record<ContentKind, ContentSchema> = {
  clinic: {
    label: "العيادة",
    noun: "العيادة",
    hint: "الاسم والشعار والهواتف وصفحات التواصل تأتي من بيانات العيادة.",
    owned: false,
    title: "name",
    fields: [
      {
        kind: "plain",
        key: "tagline",
        label: "سطر تعريفي",
        arabic: true,
        multiline: true,
        optional: true,
        hint: "يظهر تحت الاسم، وفي نتائج البحث. بدونه يظهر أول سطر من وصف العيادة.",
      },
      {
        kind: "plain",
        key: "email",
        label: "البريد الظاهر للزوار",
        placeholder: "name@example.com",
        optional: true,
      },
    ],
  },
  branches: {
    label: "الفروع",
    noun: "فرع",
    hint: "الاسم والعنوان والهاتف والمواعيد من لوحة العيادة. هنا صور الفرع فقط.",
    owned: false,
    title: "name",
    picture: "imageUrls",
    fields: [
      {
        kind: "images",
        key: "imageUrls",
        label: "صور الفرع",
        hint: "الأولى هي الغلاف: تظهر وحدها حين يعرض القسم صورة واحدة.",
      },
    ],
  },
  doctors: {
    label: "الأطباء",
    noun: "طبيب",
    hint: "الاسم والنبذة والتخصص من لوحة العيادة. هنا ما يخص الموقع فقط.",
    owned: false,
    title: "name",
    picture: "photoUrl",
    fields: [{ kind: "image", key: "photoUrl", label: "الصورة" }, SLUG],
  },
  services: {
    label: "الخدمات",
    noun: "خدمة",
    hint: "الاسم والسعر والوصف القصير من لوحة العيادة. هنا ما يخص الموقع فقط.",
    owned: false,
    title: "name",
    picture: "imageUrl",
    fields: [
      { kind: "image", key: "imageUrl", label: "الصورة" },
      {
        kind: "plain",
        key: "details",
        label: "التفاصيل",
        arabic: true,
        multiline: true,
        optional: true,
        hint: "النص الطويل في صفحة الخدمة. اترك سطرًا فارغًا بين الفقرات.",
      },
      SLUG,
    ],
  },
  specialties: {
    label: "التخصصات",
    noun: "تخصص",
    hint: "الأسماء من لوحة العيادة.",
    owned: false,
    title: "name",
    picture: "imageUrl",
    fields: [
      { kind: "image", key: "imageUrl", label: "الصورة" },
      { kind: "select", key: "icon", label: "الرمز", options: ICONS },
      {
        kind: "plain",
        key: "description",
        label: "وصف قصير",
        arabic: true,
        multiline: true,
        optional: true,
      },
      {
        kind: "plain",
        key: "concerns",
        label: "ما يشعر به المريض",
        arabic: true,
        multiline: true,
        optional: true,
        hint: "شكوى في كل سطر، بكلام المريض نفسه.",
      },
    ],
  },
  categories: {
    label: "تصنيفات الخدمات",
    noun: "تصنيف",
    hint: "الموقع يجمع الخدمات حسب التخصص. اختر تخصص كل تصنيف، أو اتركه ليظهر باسمه.",
    owned: false,
    title: "name",
    fields: [
      {
        kind: "ref",
        key: "specialtyId",
        label: "التخصص",
        from: "specialties",
        emptyLabel: "يظهر باسمه",
      },
    ],
  },
  reviews: {
    label: "آراء المرضى",
    noun: "رأي",
    hint: "انقل كلام مريض حقيقي وافق على نشره.",
    owned: true,
    title: "author",
    picture: "photoUrl",
    create: () => ({
      author: "",
      text: "",
      rating: 5,
      source: "DIRECT",
      url: null,
      photoUrl: null,
      serviceId: null,
      doctorId: null,
    }),
    fields: [
      { kind: "plain", key: "author", label: "اسم المريض", arabic: true },
      { kind: "plain", key: "text", label: "الرأي", arabic: true, multiline: true },
      { kind: "number", key: "rating", label: "التقييم من ٥", min: 1, max: 5 },
      { kind: "select", key: "source", label: "مصدر الرأي", options: SOURCES },
      {
        kind: "plain",
        key: "url",
        label: "رابط الرأي الأصلي",
        placeholder: "https://…",
        optional: true,
        url: true,
      },
      SERVICE,
      DOCTOR,
      { kind: "image", key: "photoUrl", label: "صورة المريض" },
    ],
  },
  ratings: {
    label: "متوسط التقييم",
    noun: "متوسط",
    hint: "كما يظهر على المنصة الآن. منصة واحدة في كل سطر، ويُحدّث يدويًا.",
    owned: true,
    title: "source",
    create: () => ({ source: "GOOGLE", average: 5, count: 1, url: null }),
    fields: [
      { kind: "select", key: "source", label: "المنصة", options: SOURCES },
      { kind: "number", key: "average", label: "المتوسط", min: 1, max: 5 },
      { kind: "number", key: "count", label: "عدد التقييمات", min: 1, max: 100_000 },
      {
        kind: "plain",
        key: "url",
        label: "رابط الصفحة",
        placeholder: "https://…",
        optional: true,
        url: true,
      },
    ],
  },
  cases: {
    label: "قبل وبعد",
    noun: "حالة",
    hint: "العيادة مسؤولة عن موافقة المريض على نشر صوره.",
    owned: true,
    title: "title",
    picture: "afterUrl",
    create: () => ({
      title: "",
      note: "",
      beforeUrl: null,
      afterUrl: null,
      serviceId: null,
      doctorId: null,
    }),
    fields: [
      { kind: "plain", key: "title", label: "اسم الحالة", arabic: true },
      { kind: "plain", key: "note", label: "سطر عنها", arabic: true, optional: true },
      { kind: "image", key: "beforeUrl", label: "قبل", required: true },
      { kind: "image", key: "afterUrl", label: "بعد", required: true },
      SERVICE,
      DOCTOR,
    ],
  },
  faqs: {
    label: "الأسئلة الشائعة",
    noun: "سؤال",
    hint: "السؤال عن خدمة يظهر أيضًا في صفحتها.",
    owned: true,
    title: "question",
    create: () => ({ question: "", answer: "", serviceId: null }),
    fields: [
      { kind: "plain", key: "question", label: "السؤال", arabic: true },
      { kind: "plain", key: "answer", label: "الإجابة", arabic: true, multiline: true },
      { ...SERVICE, label: "عن خدمة", emptyLabel: "سؤال عام" } as RecordField,
    ],
  },
};

export const CONTENT_KINDS = Object.keys(CONTENT) as ContentKind[];
export type ContentRow = { id: string } & Record<string, unknown>;
