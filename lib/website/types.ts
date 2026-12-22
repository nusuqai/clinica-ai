import type { Screen, ScreenDesign, SmallScreen } from "./screens";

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
  /** The same palette for dark mode. */
  dark: SchemeColors;
}

/** The colours that change between light and dark mode. */
export type SchemeColors = Pick<
  Palette,
  "primary" | "secondary" | "accent" | "background" | "surface" | "foreground" | "gradients"
>;

/** How a site looks: light, dark, or (on a published site) as the visitor's device says. */
export type Scheme = "light" | "dark";

/** Whether visitors can see the site in dark mode. */
export interface DarkMode {
  enabled: boolean;
}

/**
 * The website's own pictures of the clinic. Nothing else has a logo: the
 * dashboard and the clinic's other pages show the published one.
 */
export interface SiteBrand {
  /** In the header and footer, and wherever the clinic is named. */
  logo: string | null;
  /** On dark backgrounds; null uses the logo. */
  logoDark: string | null;
  /** The browser tab icon, square; null uses the logo. */
  icon: string | null;
  /** Shown when a page is shared (WhatsApp, Facebook…), 1200×630; null picks the page's first picture. */
  shareImage: string | null;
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
  darkMode: DarkMode;
  brand: SiteBrand;
}

// ─── Clinic content ────────────────────────────────────────────────────────────

export type SocialPlatform = "facebook" | "instagram" | "tiktok" | "youtube";

export interface SiteBranch {
  id: string;
  name: L10n;
  address: L10n;
  phone: string;
  mapsUrl: string;
  /** In order; the first is the cover. */
  images?: string[];
  /** @deprecated One photo, from before branches had several. */
  imageUrl?: string | null;
  hours: { days: L10n; time: L10n }[];
}

export interface SiteSpecialty {
  id: string;
  name: L10n;
  description: L10n;
  icon: string;
  /** How patients describe what they feel, in their own words. */
  concerns: L10n[];
  imageUrl: string | null;
}

export interface SiteDoctor {
  id: string;
  name: L10n;
  /** أخصائي / استشاري */
  title: L10n;
  specialtyId: string | null;
  photoUrl: string | null;
  yearsOfExperience: number | null;
  expertise: L10n;
  bio: L10n;
  branchIds: string[];
  /** Nearest free appointment, already worded. null = none is open. */
  nextSlot: L10n | null;
  /** The same moment as an ISO date, to find the soonest doctor. */
  nextSlotAt: string | null;
  /** Its own page on this website. */
  href?: string | null;
  /** What this doctor provides, when the clinic says so. */
  serviceIds?: string[];
}

/** Mirrors the clinic's pricing types. "after" = decided by the doctor. */
export type SitePrice =
  | { type: "fixed" | "from"; amount: number }
  | { type: "unit"; amount: number; unit: L10n }
  | { type: "after"; min: number | null; max: number | null };

export interface SiteService {
  id: string;
  specialtyId: string;
  name: L10n;
  description: L10n;
  price: SitePrice | null;
  durationMin: number | null;
  imageUrl: string | null;
  /** The longer text behind "read more". */
  details: L10n | null;
  /** Its own page on this website. */
  href?: string | null;
  /** Before and after the visit. */
  preparation?: L10n | null;
  /** false = shown on the website, but not booked through it. */
  bookable?: boolean;
}

export interface SitePackage {
  id: string;
  name: L10n;
  description: L10n;
  price: number;
  validityDays: number;
  /** "unit": counted in units such as laser pulses, not in sessions. Sessions when missing. */
  items: { name: L10n; quantity: number; unit?: PackageUnit }[];
}

export type PackageUnit = "session" | "unit";

export interface SiteOffer {
  id: string;
  label: L10n;
  details: L10n;
  /** The short, big part: "٢٥٪", "١ + ١". */
  badge: L10n;
  /** ISO date; null = always on. */
  endsAt: string | null;
}

/** Where a review was written. "direct" = given to the clinic by the patient. */
export type ReviewSource = "google" | "facebook" | "instagram" | "whatsapp" | "direct";

export interface SiteReview {
  id: string;
  author: L10n;
  text: L10n;
  /** 1 to 5. */
  rating: number;
  about: L10n | null;
  source: ReviewSource;
  /** The original post, when it is public. */
  url: string | null;
  photoUrl: string | null;
  serviceId?: string | null;
  doctorId?: string | null;
}

/** A public average, as the platform shows it. */
export interface SiteRating {
  source: ReviewSource;
  average: number;
  count: number;
  url: string | null;
}

export interface SiteFaq {
  id: string;
  /** null = about the clinic in general. */
  serviceId: string | null;
  question: L10n;
  answer: L10n;
}

export interface SiteResult {
  id: string;
  title: L10n;
  note: L10n;
  serviceId: string | null;
  beforeUrl: string;
  afterUrl: string;
  doctorId?: string | null;
}

/**
 * What a component may know about the clinic. The catalogue passes sample data;
 * a real site will pass the clinic's own. Any list can be empty.
 */
export interface SiteData {
  name: L10n;
  tagline: L10n;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  socials: { platform: SocialPlatform; url: string }[];
  branches: SiteBranch[];
  specialties: SiteSpecialty[];
  doctors: SiteDoctor[];
  services: SiteService[];
  packages: SitePackage[];
  offers: SiteOffer[];
  reviews: SiteReview[];
  ratings: SiteRating[];
  faqs: SiteFaq[];
  results: SiteResult[];
}

/** The service or doctor a details page is about (see SitePage.record). */
export type CurrentRecord =
  { kind: "service"; service: SiteService } | { kind: "doctor"; doctor: SiteDoctor };

/** Name, numbers and social pages: what a header or footer shows. */
export const CONTACT_KEYS = ["name", "tagline", "phone", "whatsapp", "email", "socials"] as const;
export type ContactKey = (typeof CONTACT_KEYS)[number];

/** A part of the clinic's data that a section can replace with its own. */
export type DataKey = Exclude<keyof SiteData, ContactKey> | "contact";

/** One section of a page: which component, and what differs from its variant. */
export interface SiteSection {
  component: string;
  /** Left out = the component's first variant. */
  variant?: string;
  config?: Record<string, unknown>;
  /** Content written for this section only. Absent = the clinic's data. */
  own?: Partial<SiteData>;
  /** Kept in the page but not shown. */
  hidden?: boolean;
  /** Screen sizes it is not shown on. Absent = all of them. */
  hideOn?: Screen[];
  /**
   * Another design for a smaller screen. The content stays the section's own;
   * the phone follows the tablet until it has its own. See lib/website/screens.
   */
  screens?: Partial<Record<SmallScreen, ScreenDesign>>;
  /**
   * Backgrounds, colours and pictures used instead in dark mode, by option key
   * (only options of the kinds in DARK_FIELDS). The same on every screen size.
   */
  dark?: Record<string, unknown>;
}

// ─── A whole website ───────────────────────────────────────────────────────────

export interface SitePage {
  id: string;
  /** "/" for the home page, "/about" for the others. */
  path: string;
  title: L10n;
  /** Every website has it: it can be redesigned but not deleted or moved. */
  required?: boolean;
  /** Shown without the header, footer and floating buttons. */
  bare?: boolean;
  /**
   * One design for every service or doctor. The last part of its address is
   * the record's own: "/services/*" is drawn at /services/teeth-whitening.
   */
  record?: RecordKind;
  /** What search engines and shared links show. Empty = written automatically. */
  seo?: PageSeo;
  sections: SiteSection[];
}

export type RecordKind = "service" | "doctor";

export interface PageSeo {
  title?: L10n;
  description?: L10n;
  imageUrl?: string | null;
  /** Asks search engines to leave the page out. */
  noindex?: boolean;
}

/** What booking buttons do: go to /book, or open the same steps in a window. */
export type BookingMode = "page" | "popup";

/** The design of a website, as it is saved. Never holds the clinic's records. */
export interface SiteDesign {
  /** Shape of this JSON. Older ones are upgraded in lib/website/design.ts. */
  schemaVersion: number;
  theme: SiteTheme;
  booking: BookingMode;
  /** The same on every page. */
  header: SiteSection;
  footer: SiteSection;
  /** Contact buttons that stay on screen. */
  floating: SiteSection;
  /** The AI assistant, open from every page. */
  chat: SiteSection;
  pages: SitePage[];
}

/** A design with the clinic it is drawn for, as the builder works on it. */
export interface Site extends SiteDesign {
  id: string;
  name: string;
  description: string;
  data: SiteData;
}
