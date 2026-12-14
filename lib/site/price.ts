import { formatAmount } from "@/lib/currency";
import type { SitePrice } from "./data";
import type { Locale } from "./schema";

// Price lines for clinic websites, in the site's language. The dashboards use
// lib/catalog.ts (Arabic only); this is the public, two-language counterpart.

const CURRENCY: Record<Locale, string> = { ar: "جنيه", en: "EGP" };

const WORDS = {
  free: { ar: "مجاناً", en: "Free" },
  from: { ar: "يبدأ من", en: "From" },
  byDoctor: { ar: "حسب الطبيب", en: "Varies by doctor" },
  byQuantity: { ar: "حسب الكمية", en: "By quantity" },
  afterVisit: { ar: "يُحدَّد بعد الكشف", en: "Set after the visit" },
  about: { ar: "تقريباً", en: "about" },
  unit: { ar: "وحدة", en: "unit" },
} as const;

const w = (key: keyof typeof WORDS, locale: Locale) => WORDS[key][locale];

export function money(amount: number, locale: Locale): string {
  return `${formatAmount(amount)} ${CURRENCY[locale]}`;
}

const textOnly = (text: string): SitePrice => ({ text, amount: null, unit: "", prefix: "" });

function single(amount: number, locale: Locale, prefix = "", perUnit = ""): SitePrice {
  const unit = perUnit ? `${CURRENCY[locale]} / ${perUnit}` : CURRENCY[locale];
  return {
    text: [prefix, formatAmount(amount), unit].filter(Boolean).join(" "),
    amount: formatAmount(amount),
    unit,
    prefix,
  };
}

export function sitePrice(
  s: {
    pricingType: string;
    price: number | null;
    unitLabel: string | null;
    priceMin?: number | null;
    priceMax?: number | null;
    tiers?: readonly { price: number }[];
  },
  locale: Locale
): SitePrice {
  switch (s.pricingType) {
    case "FREE":
      return textOnly(w("free", locale));
    case "AFTER_SERVICE": {
      const { priceMin: min, priceMax: max } = s;
      if (min == null && max == null) return textOnly(w("afterVisit", locale));
      const range =
        min != null && max != null && min !== max
          ? `${formatAmount(min)} – ${money(max, locale)}`
          : money((min ?? max) as number, locale);
      return textOnly(`${w("afterVisit", locale)} (${w("about", locale)} ${range})`);
    }
    case "TIERED": {
      const lowest = Math.min(...(s.tiers ?? []).map((t) => t.price));
      return Number.isFinite(lowest)
        ? single(lowest, locale, w("from", locale), s.unitLabel ?? "")
        : textOnly(w("byQuantity", locale));
    }
    case "PER_UNIT":
      return s.price == null
        ? textOnly(w("byDoctor", locale))
        : single(s.price, locale, "", s.unitLabel ?? w("unit", locale));
    case "STARTING_FROM":
      return s.price == null
        ? textOnly(w("byDoctor", locale))
        : single(s.price, locale, w("from", locale));
    default:
      return s.price == null ? textOnly(w("byDoctor", locale)) : single(s.price, locale);
  }
}

/** The price after an offer, shaped like the service's own price. */
export function offerPrice(
  offerAmount: number,
  s: { pricingType: string; unitLabel: string | null },
  locale: Locale
): SitePrice {
  return single(
    offerAmount,
    locale,
    "",
    s.pricingType === "PER_UNIT" ? (s.unitLabel ?? w("unit", locale)) : ""
  );
}

/** "YYYY-MM-DD" → "31 Dec" / "31 ديسمبر". */
export function shortDate(isoDay: string, locale: Locale): string {
  const d = new Date(`${isoDay}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(d);
}
