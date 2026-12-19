import type { FontPair, TypeSettings } from "./types";

/**
 * The font system: ready-made heading + body pairs (all cover Arabic and
 * Latin), and one scale that sizes every text on a site.
 */
export const FONT_PAIRS: FontPair[] = [
  {
    id: "readex-tajawal",
    name: { ar: "واضح ومتوازن", en: "Readex Pro + Tajawal" },
    description: "الخيار الآمن لأي عيادة: عناوين حديثة ونص سهل القراءة.",
    heading: "Site Readex Pro",
    body: "Site Tajawal",
    headingWeight: 600,
    headingLineHeight: 1.35,
  },
  {
    id: "cairo",
    name: { ar: "قوي ومألوف", en: "Cairo" },
    description: "خط واحد بأوزان ثقيلة، حضوره قوي في العناوين القصيرة.",
    heading: "Site Cairo",
    body: "Site Cairo",
    headingWeight: 800,
    headingLineHeight: 1.4,
  },
  {
    id: "alexandria-almarai",
    name: { ar: "عريض وحديث", en: "Alexandria + Almarai" },
    description: "حروف عريضة هندسية. يناسب المراكز الكبيرة والتقنية.",
    heading: "Site Alexandria",
    body: "Site Almarai",
    headingWeight: 600,
    headingLineHeight: 1.4,
  },
  {
    id: "plex",
    name: { ar: "دقيق ومهني", en: "IBM Plex Sans Arabic" },
    description: "هادئ ودقيق. يناسب الجراحة والتخصصات الدقيقة.",
    heading: "Site IBM Plex Sans Arabic",
    body: "Site IBM Plex Sans Arabic",
    headingWeight: 600,
    headingLineHeight: 1.4,
  },
  {
    id: "kufi-noto",
    name: { ar: "كوفي رسمي", en: "Noto Kufi + Noto Sans" },
    description: "كوفي ثابت للعناوين. يناسب المستشفيات والجهات الرسمية.",
    heading: "Site Noto Kufi Arabic",
    body: "Site Noto Sans Arabic",
    headingWeight: 700,
    headingLineHeight: 1.6,
  },
  {
    id: "naskh-noto",
    name: { ar: "نسخ أنيق", en: "Noto Naskh + Noto Sans" },
    description: "عناوين نسخ كلاسيكية بإحساس شخصي. يناسب عيادة الطبيب الواحد.",
    heading: "Site Noto Naskh Arabic",
    body: "Site Noto Sans Arabic",
    headingWeight: 600,
    headingLineHeight: 1.55,
  },
  {
    id: "messiri-almarai",
    name: { ar: "ناعم وراقٍ", en: "El Messiri + Almarai" },
    description: "عناوين انسيابية مميزة. يناسب التجميل والعناية بالبشرة.",
    heading: "Site El Messiri",
    body: "Site Almarai",
    headingWeight: 600,
    headingLineHeight: 1.4,
  },
  {
    id: "baloo-tajawal",
    name: { ar: "مرح وودود", en: "Baloo Bhaijaan + Tajawal" },
    description: "حروف مستديرة مرحة. يناسب عيادات الأطفال.",
    heading: "Site Baloo Bhaijaan 2",
    body: "Site Tajawal",
    headingWeight: 700,
    headingLineHeight: 1.35,
  },
];

export const DEFAULT_TYPE: TypeSettings = {
  pairId: FONT_PAIRS[0].id,
  baseSize: 16,
  scale: 1.25,
  headingWeight: null,
};

export const getFontPair = (id: string) => FONT_PAIRS.find((p) => p.id === id) ?? FONT_PAIRS[0];

/** Text steps: -1 small print, 0 body, 1–6 headings from smallest to largest. */
export const TYPE_STEPS = [-1, 0, 1, 2, 3, 4, 5, 6] as const;

export const stepPx = ({ baseSize, scale }: TypeSettings, step: number) =>
  step < 0 ? Math.max(12, baseSize * 0.875) : baseSize * scale ** step;

/** Font variables. Large steps shrink with the screen so headings fit on phones. */
export function typeVars(type: TypeSettings): Record<string, string> {
  const pair = getFontPair(type.pairId);
  const vars: Record<string, string> = {
    // The names the app's Tailwind `font-heading` / `font-sans` already read.
    "--font-cairo": `"${pair.heading}"`,
    "--font-tajawal": `"${pair.body}"`,
    "--heading-weight": String(type.headingWeight ?? pair.headingWeight),
    "--heading-leading": String(pair.headingLineHeight),
  };
  for (const step of TYPE_STEPS) {
    const max = stepPx(type, step);
    const min = step >= 3 ? max * (1 - 0.09 * (step - 1)) : max;
    const name = `--step-${step < 0 ? "sm" : step}`;
    vars[name] =
      step >= 3
        ? `clamp(${(min / 16).toFixed(3)}rem, ${(min / 16 - ((max - min) / 16) * 0.45).toFixed(3)}rem + ${(((max - min) / 16) * 1.93).toFixed(2)}vw, ${(max / 16).toFixed(3)}rem)`
        : `${(max / 16).toFixed(3)}rem`;
  }
  return vars;
}
