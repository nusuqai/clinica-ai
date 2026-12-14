import { z } from "zod";
import { FONT_PAIR_KEYS } from "./font-pairs";

// The website builder's document: everything a clinic's landing page is made
// of, stored as one JSON value (ClinicSite.draft / .published) and validated
// here on every write and read. See docs/website-builder.md.

export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const locale = z.enum(LOCALES);

export const dirOf = (l: Locale): "rtl" | "ltr" => (l === "ar" ? "rtl" : "ltr");

/** A piece of text in each of the site's languages. */
export const lText = z
  .object({ ar: z.string().max(4000).optional(), en: z.string().max(4000).optional() })
  .default({});
export type LText = z.infer<typeof lText>;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

// ─── Theme ────────────────────────────────────────────────────────────────────

export const RADII = ["none", "sm", "md", "lg", "xl"] as const;
export const DENSITIES = ["compact", "regular", "airy"] as const;
export const BUTTON_SHAPES = ["square", "soft", "pill"] as const;
export const MOTIONS = ["none", "subtle", "expressive"] as const;

export const siteTheme = z.object({
  mode: z.enum(["light", "dark"]).default("light"),
  colors: z.object({
    /** Filled buttons, strong blocks. */
    primary: hex,
    /** The one highlight colour: links, marks, small details. */
    accent: hex,
    /** Page background. */
    background: hex,
    /** Cards and raised areas. */
    surface: hex,
    /** Body text. */
    ink: hex,
    /** Headings; defaults to a colour derived from primary / ink. */
    heading: hex.optional(),
  }),
  fontPair: z.enum(FONT_PAIR_KEYS).default("readex-tajawal"),
  radius: z.enum(RADII).default("md"),
  density: z.enum(DENSITIES).default("regular"),
  buttonShape: z.enum(BUTTON_SHAPES).default("soft"),
});
export type SiteTheme = z.infer<typeof siteTheme>;

// ─── Building blocks used inside sections ─────────────────────────────────────

export const BUTTON_ACTIONS = ["book", "whatsapp", "call", "section", "link"] as const;

export const siteButton = z.object({
  label: lText,
  /** book → the booking section; whatsapp / call → the clinic's numbers;
      section → another section on the page; link → any URL. */
  action: z.enum(BUTTON_ACTIONS).default("book"),
  /** Section id for "section", URL for "link". */
  target: z.string().max(400).optional(),
  style: z.enum(["primary", "secondary", "quiet"]).default("primary"),
});
export type SiteButton = z.infer<typeof siteButton>;

export const siteImage = z.object({
  url: z.string().max(800),
  alt: lText,
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});
export type SiteImage = z.infer<typeof siteImage>;

/** Which of the clinic's records a dynamic section shows. */
export const dataSource = z
  .object({
    /** all → every active record, in the clinic's own order; pick → `ids`, in that order. */
    mode: z.enum(["all", "pick"]).default("all"),
    ids: z.array(z.string().max(60)).max(200).default([]),
    limit: z.number().int().min(1).max(200).optional(),
  })
  .default({ mode: "all", ids: [] });
export type DataSource = z.infer<typeof dataSource>;

// ─── Sections ─────────────────────────────────────────────────────────────────

export const SECTION_TYPES = [
  "hero",
  "about",
  "credentials",
  "services",
  "packages",
  "offers",
  "doctors",
  "specialties",
  "stats",
  "testimonials",
  "faq",
  "branches",
  "booking",
  "cta",
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

/** Background treatment of a section band. */
export const TONES = ["canvas", "surface", "tint", "inverse"] as const;
export type Tone = (typeof TONES)[number];

/** How a section's content arrives as it scrolls into view. */
export const REVEALS = ["inherit", "none", "fade", "rise", "unveil", "cascade"] as const;
export type Reveal = (typeof REVEALS)[number];

export const siteSection = z.object({
  id: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[a-z0-9-]+$/),
  type: z.enum(SECTION_TYPES),
  variant: z.string().max(40),
  hidden: z.boolean().default(false),
  tone: z.enum(TONES).default("canvas"),
  reveal: z.enum(REVEALS).default("inherit"),
  /** Shown in the header navigation under this label; empty = not in the nav. */
  navLabel: lText,
  /** Validated against the section type's own schema (lib/site/sections.ts). */
  props: z.record(z.string(), z.unknown()).default({}),
});
export type SiteSection = z.infer<typeof siteSection>;

// ─── Document ─────────────────────────────────────────────────────────────────

export const HEADER_VARIANTS = ["bar", "floating", "stacked"] as const;
export const FOOTER_VARIANTS = ["columns", "minimal", "wordmark"] as const;

export const siteDocument = z
  .object({
    v: z.literal(1),
    templateKey: z.string().max(40),
    locales: z.object({
      default: locale,
      enabled: z.array(locale).min(1).max(2),
    }),
    theme: siteTheme,
    /** Overrides of the clinic's own name / logo, per language. */
    brand: z
      .object({
        name: lText,
        tagline: lText,
        logoUrl: z.string().max(800).nullable().default(null),
      })
      .default({ name: {}, tagline: {}, logoUrl: null }),
    settings: z
      .object({
        showPrices: z.boolean().default(true),
        motion: z.enum(MOTIONS).default("subtle"),
      })
      .default({ showPrices: true, motion: "subtle" }),
    header: z
      .object({
        variant: z.enum(HEADER_VARIANTS).default("bar"),
        cta: siteButton.nullable().default(null),
      })
      .default({ variant: "bar", cta: null }),
    sections: z.array(siteSection).max(40),
    footer: z
      .object({
        variant: z.enum(FOOTER_VARIANTS).default("columns"),
        note: lText,
      })
      .default({ variant: "columns", note: {} }),
    seo: z
      .object({
        title: lText,
        description: lText,
        ogImageUrl: z.string().max(800).nullable().default(null),
        noindex: z.boolean().default(false),
      })
      .default({ title: {}, description: {}, ogImageUrl: null, noindex: false }),
    /**
     * Translations of the clinic's own records for the site's other language,
     * keyed "<entity>.<id>.<field>" — e.g. `en["service.<id>.name"]`. Clinic
     * data is stored in one language; this fills the gap on a bilingual site.
     */
    dataText: z.record(z.string(), z.record(z.string(), z.string().max(2000))).default({}),
  })
  .refine((d) => d.locales.enabled.includes(d.locales.default), {
    message: "The default language must be one of the enabled languages",
    path: ["locales", "default"],
  })
  .refine((d) => new Set(d.sections.map((s) => s.id)).size === d.sections.length, {
    message: "Section ids must be unique",
    path: ["sections"],
  });

export type SiteDocument = z.infer<typeof siteDocument>;

/** Parses a stored document; null when it is missing or no longer valid. */
export function readSiteDocument(value: unknown): SiteDocument | null {
  const parsed = siteDocument.safeParse(value);
  return parsed.success ? parsed.data : null;
}
