import type { Locale, LText } from "./schema";

// Text helpers for clinic websites: picking a language, filling placeholders,
// and the fixed interface strings of the site chrome in both languages.

/** The text in `locale`, falling back to the other language, then to "". */
export function pick(text: LText | null | undefined, locale: Locale): string {
  if (!text) return "";
  const own = text[locale]?.trim();
  if (own) return own;
  return (locale === "ar" ? text.en : text.ar)?.trim() ?? "";
}

export const hasText = (text: LText | null | undefined, locale: Locale) =>
  pick(text, locale) !== "";

const VAR_KEYS = [
  "clinic",
  "doctor",
  "specialty",
  "years",
  "doctors",
  "services",
  "branches",
] as const;

/**
 * Values the placeholders stand for: `{clinic}`, `{doctor}`, `{specialty}`,
 * `{years}` (the solo doctor's experience) and the counts `{doctors}`,
 * `{services}`, `{branches}`.
 */
export type TextVars = Partial<Record<(typeof VAR_KEYS)[number], string>>;

const VAR_PATTERN = new RegExp(`\\{(${VAR_KEYS.join("|")})\\}`, "g");

/**
 * Fills the placeholders. A text that uses a placeholder the clinic has no
 * value for becomes empty, so a half-sentence is never shown.
 */
export function fill(text: string, vars: TextVars): string {
  let missing = false;
  const out = text.replace(VAR_PATTERN, (_, k: keyof TextVars) => {
    const value = vars[k];
    if (!value) missing = true;
    return value ?? "";
  });
  return missing ? "" : out.trim();
}

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Western digits for English; Arabic sites keep the digits as written. */
export function formatNumber(n: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US").format(n);
}

export const toArabicDigits = (s: string) => s.replace(/\d/g, (d) => AR_DIGITS[Number(d)]);

const STRINGS = {
  book: { ar: "احجز موعد", en: "Book an appointment" },
  bookShort: { ar: "احجز", en: "Book" },
  bookWith: { ar: "احجز مع", en: "Book with" },
  whatsapp: { ar: "واتساب", en: "WhatsApp" },
  call: { ar: "اتصل بنا", en: "Call us" },
  login: { ar: "تسجيل الدخول", en: "Sign in" },
  account: { ar: "حسابي", en: "My account" },
  dashboard: { ar: "لوحة التحكم", en: "Dashboard" },
  menu: { ar: "القائمة", en: "Menu" },
  close: { ar: "إغلاق", en: "Close" },
  language: { ar: "English", en: "العربية" },
  skip: { ar: "تخطَّ إلى المحتوى", en: "Skip to content" },
  all: { ar: "الكل", en: "All" },
  from: { ar: "من", en: "From" },
  to: { ar: "إلى", en: "to" },
  perUnit: { ar: "لكل", en: "per" },
  askPrice: { ar: "السعر عند الزيارة", en: "Price on visit" },
  minutes: { ar: "دقيقة", en: "min" },
  validFor: { ar: "صالحة", en: "Valid for" },
  days: { ar: "يوم", en: "days" },
  includes: { ar: "تشمل", en: "Includes" },
  offer: { ar: "عرض", en: "Offer" },
  until: { ar: "حتى", en: "Until" },
  instead: { ar: "بدلاً من", en: "was" },
  doctor: { ar: "طبيب", en: "doctor" },
  doctors: { ar: "الأطباء", en: "Doctors" },
  doctorsCount: { ar: "طبيباً", en: "doctors" },
  specialties: { ar: "التخصصات", en: "Specialties" },
  services: { ar: "الخدمات", en: "Services" },
  servicesCount: { ar: "خدمة", en: "services" },
  branches: { ar: "الفروع", en: "Locations" },
  branchesCount: { ar: "فروع", en: "locations" },
  visits: { ar: "زيارة مكتملة", en: "completed visits" },
  years: { ar: "سنة خبرة", en: "years of experience" },
  mainBranch: { ar: "الفرع الرئيسي", en: "Main location" },
  directions: { ar: "الاتجاهات", en: "Directions" },
  hours: { ar: "مواعيد العمل", en: "Opening hours" },
  closed: { ar: "مغلق", en: "Closed" },
  today: { ar: "اليوم", en: "Today" },
  openNow: { ar: "مفتوح الآن", en: "Open now" },
  closedNow: { ar: "مغلق الآن", en: "Closed now" },
  opensAt: { ar: "يفتح", en: "Opens" },
  address: { ar: "العنوان", en: "Address" },
  phone: { ar: "الهاتف", en: "Phone" },
  landmark: { ar: "أقرب معلم", en: "Nearest landmark" },
  parking: { ar: "يتوفر موقف سيارات", en: "Parking available" },
  qualifications: { ar: "المؤهلات العلمية", en: "Qualifications" },
  expertise: { ar: "مجالات الخبرة", en: "Areas of expertise" },
  children: { ar: "يستقبل الأطفال", en: "Sees children" },
  followUs: { ar: "تابعنا", en: "Follow us" },
  contact: { ar: "تواصل معنا", en: "Contact" },
  rights: { ar: "جميع الحقوق محفوظة", en: "All rights reserved" },
  more: { ar: "عرض المزيد", en: "Show more" },
  less: { ar: "عرض أقل", en: "Show less" },
  noResults: { ar: "لا توجد نتائج", en: "Nothing found" },
  bookingLangNote: {
    ar: "",
    en: "Booking is currently available in Arabic.",
  },
  underConstruction: { ar: "الموقع قيد الإنشاء", en: "This website is under construction" },
  underConstructionText: {
    ar: "نجهّز موقعنا الجديد. يمكنك التواصل معنا أو تسجيل الدخول لمتابعة مواعيدك.",
    en: "Our new website is on its way. You can still reach us or sign in to manage your appointments.",
  },
  previewBanner: {
    ar: "معاينة — هذه النسخة غير منشورة",
    en: "Preview — this version is not published",
  },
} as const;

export type StringKey = keyof typeof STRINGS;

/** A fixed interface string of the site chrome. */
export const ui = (key: StringKey, locale: Locale): string => STRINGS[key][locale];

// The site's own weekday keys. The database stores short codes (SUN…SAT);
// server/services/site-data.ts converts them, and the type keeps the two apart.
const DAY_KEYS = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
] as const;

export type SiteDay = (typeof DAY_KEYS)[number];

const DAY_NAMES: Record<SiteDay, LText> = {
  SUNDAY: { ar: "الأحد", en: "Sunday" },
  MONDAY: { ar: "الاثنين", en: "Monday" },
  TUESDAY: { ar: "الثلاثاء", en: "Tuesday" },
  WEDNESDAY: { ar: "الأربعاء", en: "Wednesday" },
  THURSDAY: { ar: "الخميس", en: "Thursday" },
  FRIDAY: { ar: "الجمعة", en: "Friday" },
  SATURDAY: { ar: "السبت", en: "Saturday" },
};

export const dayName = (day: SiteDay, locale: Locale): string => pick(DAY_NAMES[day], locale);

/** Week order as shown on a clinic site: Saturday first (the local working week). */
export const WEEK_ORDER = [
  "SATURDAY",
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
] as const satisfies readonly SiteDay[];

/** "HH:MM" (24h) → "9:00 AM" / "9:00 ص". */
export function formatTime(hhmm: string | null | undefined, locale: Locale): string {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return hhmm;
  const suffix = h >= 12 ? (locale === "ar" ? "م" : "PM") : locale === "ar" ? "ص" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m || 0).padStart(2, "0")} ${suffix}`;
}

/** The weekday key ("MONDAY"…) right now in the clinic's time zone. */
export function todayKey(timezone: string, now = new Date()): SiteDay {
  const name = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: timezone })
    .format(now)
    .toUpperCase();
  return (DAY_KEYS as readonly string[]).includes(name) ? (name as SiteDay) : "SUNDAY";
}

/** "HH:MM" right now in the clinic's time zone. */
export function nowTime(timezone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: timezone,
  }).format(now);
  return parts.replace(/^24/, "00");
}

/**
 * Whether a branch is open at this moment, from its hours for today. Null when
 * today has no hours row. A closing time at or before the opening time means
 * the day runs past midnight.
 */
export function openState(
  hours: { day: SiteDay; closed: boolean; open: string | null; close: string | null }[],
  timezone: string,
  now = new Date()
): { open: boolean; until: string | null; opensAt: string | null } | null {
  const today = hours.find((h) => h.day === todayKey(timezone, now));
  if (!today) return null;
  if (today.closed || !today.open || !today.close)
    return { open: false, until: null, opensAt: null };
  const t = nowTime(timezone, now);
  const overnight = today.close <= today.open;
  const open = overnight ? t >= today.open || t < today.close : t >= today.open && t < today.close;
  return {
    open,
    until: open ? today.close : null,
    opensAt: !open && t < today.open ? today.open : null,
  };
}

// Arabic: [after 11+, after 3–10, exactly one, exactly two]. English: [one, many].
const NOUNS = {
  service: { ar: ["خدمة", "خدمات", "خدمة واحدة", "خدمتان"], en: ["service", "services"] },
  doctor: { ar: ["طبيباً", "أطباء", "طبيب واحد", "طبيبان"], en: ["doctor", "doctors"] },
  branch: { ar: ["فرعاً", "فروع", "فرع واحد", "فرعان"], en: ["location", "locations"] },
  year: {
    ar: ["سنة خبرة", "سنوات خبرة", "سنة خبرة", "سنتا خبرة"],
    en: ["year of experience", "years of experience"],
  },
  visit: {
    ar: ["زيارة مكتملة", "زيارات مكتملة", "زيارة مكتملة", "زيارتان مكتملتان"],
    en: ["completed visit", "completed visits"],
  },
} as const;

/**
 * The noun set under a number shown on its own (a statistic). Arabic takes the
 * plural for 2–10 (and 102–110, …) and the singular otherwise; English takes
 * the plural except for 1.
 */
export function countNoun(key: keyof typeof NOUNS, n: number, locale: Locale): string {
  const forms = NOUNS[key][locale];
  if (locale === "en") return n === 1 ? forms[0] : forms[1];
  const rest = n % 100;
  return rest >= 2 && rest <= 10 ? forms[1] : forms[0];
}

/**
 * A count in a sentence: "82 خدمة", "6 locations". Arabic writes one and two
 * as words ("طبيب واحد", "طبيبان"), without the digit.
 */
export function counted(key: keyof typeof NOUNS, n: number, locale: Locale): string {
  if (locale === "ar" && (n === 1 || n === 2)) return NOUNS[key].ar[n + 1];
  return `${formatNumber(n, locale)} ${countNoun(key, n, locale)}`;
}
