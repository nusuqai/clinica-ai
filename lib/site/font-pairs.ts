// The typeface pairs a clinic website can use. Metadata only, so the editor can
// import it; the font files themselves are declared in
// components/site/site-fonts.ts.

export const FONT_PAIR_KEYS = [
  "markazi-plex",
  "alexandria-plex",
  "readex-naskh",
  "baloo-rubik",
  "readex-tajawal",
] as const;

export type FontPairKey = (typeof FONT_PAIR_KEYS)[number];

export interface FontPairInfo {
  key: FontPairKey;
  /** Editor label (the platform console is Arabic). */
  label: string;
  display: string;
  body: string;
  /** One line on the character of the pair, shown in the editor. */
  note: string;
  /** Weight of section headings, and of the page's main headline. */
  headingWeight: number;
  heroWeight: number;
}

export const FONT_PAIRS: Record<FontPairKey, FontPairInfo> = {
  "markazi-plex": {
    key: "markazi-plex",
    label: "مركزي + بليكس",
    display: "Markazi Text",
    body: "IBM Plex Sans Arabic",
    note: "عناوين نسخية بطابع تحريري مع نص واضح",
    headingWeight: 600,
    heroWeight: 500,
  },
  "alexandria-plex": {
    key: "alexandria-plex",
    label: "الإسكندرية + بليكس",
    display: "Alexandria",
    body: "IBM Plex Sans Arabic",
    note: "عناوين هندسية عريضة تشبه لافتات الإرشاد",
    headingWeight: 700,
    heroWeight: 700,
  },
  "readex-naskh": {
    key: "readex-naskh",
    label: "ريدكس + نسخ",
    display: "Readex Pro",
    body: "Noto Naskh Arabic",
    note: "عناوين خفيفة هادئة مع نص نسخي للقراءة الطويلة",
    headingWeight: 500,
    heroWeight: 300,
  },
  "baloo-rubik": {
    key: "baloo-rubik",
    label: "بالو + روبيك",
    display: "Baloo Bhaijaan 2",
    body: "Rubik",
    note: "حروف مستديرة ودودة",
    headingWeight: 700,
    heroWeight: 700,
  },
  "readex-tajawal": {
    key: "readex-tajawal",
    label: "ريدكس + تجوال",
    display: "Readex Pro",
    body: "Tajawal",
    note: "حديث ومحايد",
    headingWeight: 600,
    heroWeight: 600,
  },
};
