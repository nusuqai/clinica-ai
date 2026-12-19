/**
 * Shared vocabulary of the website builder. Everything here is plain JSON: a
 * site is described by data only, so a person (config panel) or an AI can
 * produce the same description.
 */

export type Locale = "ar" | "en";

/** A text in both site languages. */
export interface L10n {
  ar: string;
  en: string;
}

export const t = (text: L10n, locale: Locale) => text[locale] || text.ar;

// ─── Colours ───────────────────────────────────────────────────────────────────

export interface Gradient {
  type: "linear" | "radial";
  /** Degrees, linear only. */
  angle: number;
  /** Two or three #rrggbb colours. */
  stops: string[];
}

export type GradientSlot = "brand" | "deep" | "soft";

/** The colours someone picks. Every other colour on a site is derived from these. */
export interface Palette {
  id: string;
  name: L10n;
  /** When to choose it — shown in the catalogue and readable by an AI. */
  description: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  foreground: string;
  gradients: Record<GradientSlot, Gradient>;
}

/** Named backgrounds. Each one re-colours everything placed on it. */
export type Tone =
  | "page"
  | "surface"
  | "muted"
  | "primary"
  | "accent"
  | "gradient-brand"
  | "gradient-deep"
  | "gradient-soft";

export type Background =
  | { type: "tone"; tone: Tone }
  /** Exact colour; `text: null` picks a readable one. */
  | { type: "color"; color: string; text: string | null }
  | { type: "gradient"; gradient: Gradient; text: string | null };

// ─── Type ──────────────────────────────────────────────────────────────────────

export interface FontPair {
  id: string;
  name: L10n;
  description: string;
  /** CSS family names declared in components/website/fonts/fonts.css. */
  heading: string;
  body: string;
  headingWeight: number;
  headingLineHeight: number;
}

export interface TypeSettings {
  pairId: string;
  /** Body text size in px. */
  baseSize: number;
  /** Ratio between heading steps. */
  scale: number;
  /** null = the pair's own weight. */
  headingWeight: number | null;
}

export type MotionLevel = "none" | "subtle" | "rich";

export interface SiteTheme {
  palette: Palette;
  type: TypeSettings;
  motion: MotionLevel;
}

// ─── Clinic content ────────────────────────────────────────────────────────────

export type SocialPlatform = "facebook" | "instagram" | "youtube";

export interface SiteBranch {
  id: string;
  name: L10n;
  address: L10n;
  phone: string;
  mapsUrl: string;
  hours: { days: L10n; time: L10n }[];
}

export interface SiteSpecialty {
  id: string;
  name: L10n;
  description: L10n;
  icon: string;
}

/**
 * What a component may know about the clinic. The catalogue passes sample data;
 * a real site will pass the clinic's own. Any list can be empty.
 */
export interface SiteData {
  name: L10n;
  tagline: L10n;
  logoUrl: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  socials: { platform: SocialPlatform; url: string }[];
  branches: SiteBranch[];
  specialties: SiteSpecialty[];
}
