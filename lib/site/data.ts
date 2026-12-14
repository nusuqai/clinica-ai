import type { SiteDay } from "./text";
import type { DataSource, Locale, LText } from "./schema";
import type { SiteClinicKind } from "./sections";

// The clinic records a website section can show, already localized and reduced
// to what is public. Built by server/services/site-data.ts.

export interface SitePrice {
  /** The full price line: "350 جنيه", "From 900 EGP", "Decided at the visit". */
  text: string;
  /** The number alone when the price is a single amount, for large display. */
  amount: string | null;
  /** What follows the amount: the currency, plus "/ unit" when priced per unit. */
  unit: string;
  /** What precedes it: "From" / "يبدأ من". */
  prefix: string;
}

export interface SiteOffer {
  label: string;
  price: SitePrice;
  /** "31 Dec" / "٣١ ديسمبر"; empty when the offer has no end date. */
  endsOn: string;
}

export interface SiteService {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  description: string;
  imageUrl: string | null;
  duration: string;
  bookable: boolean;
  price: SitePrice;
  offer: SiteOffer | null;
}

export interface SitePackage {
  id: string;
  name: string;
  categoryName: string;
  description: string;
  terms: string;
  includes: string[];
  price: SitePrice;
  /** The amount as a number, for the package request dialog. */
  priceValue: number;
  validityDays: number;
  /** Branches that sell it. */
  branches: { id: string; name: string }[];
}

export interface SiteDoctor {
  id: string;
  /** Name as stored, used by the booking flow. */
  name: string;
  /** Name with the title prefix, for display. */
  displayName: string;
  /** "Consultant, plastic surgery" — title and specialty, whichever exist. */
  subtitle: string;
  specialtyId: string | null;
  specialty: string;
  bio: string;
  qualifications: string[];
  expertise: string[];
  years: number | null;
  photoUrl: string | null;
  sex: "MALE" | "FEMALE" | null;
  acceptsChildren: boolean;
  /** Names of the services they provide. */
  services: string[];
  /** The doctor as the booking flow shows them (always Arabic, as stored). */
  booking: { name: string; displayName: string; specialty: string; services: string[] };
}

export interface SiteHours {
  day: SiteDay;
  closed: boolean;
  open: string | null;
  close: string | null;
}

export interface SitePhone {
  type: "LANDLINE" | "MOBILE" | "WHATSAPP";
  number: string;
  label: string;
}

export interface SiteBranch {
  id: string;
  name: string;
  isMain: boolean;
  address: string;
  mapsUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  landmark: string;
  directions: string;
  hasParking: boolean;
  phones: SitePhone[];
  hours: SiteHours[];
}

export interface SiteFaq {
  id: string;
  question: string;
  answer: string;
}

export interface SiteTestimonial {
  id: string;
  name: string;
  note: string;
  quote: string;
  rating: number | null;
}

export interface SiteData {
  locale: Locale;
  clinic: {
    id: string;
    slug: string;
    kind: SiteClinicKind;
    /** Display name for this language (site override, else the clinic's own). */
    name: string;
    tagline: string;
    description: string;
    logoUrl: string | null;
    timezone: string;
  };
  showPrices: boolean;
  /** The one doctor of a solo clinic; null on a center. */
  soloDoctor: SiteDoctor | null;
  doctors: SiteDoctor[];
  specialties: { id: string; name: string; count: number }[];
  categories: { id: string; name: string }[];
  services: SiteService[];
  packages: SitePackage[];
  branches: SiteBranch[];
  phones: SitePhone[];
  socials: { platform: string; url: string }[];
  faqs: SiteFaq[];
  testimonials: SiteTestimonial[];
  counts: { doctors: number; services: number; branches: number; visits: number };
  /** The number a WhatsApp / call button uses; null when the clinic has none. */
  whatsapp: string | null;
  callNumber: string | null;
}

/** Applies a section's source to a list: everything, or the picked ids in order. */
export function applySource<T extends { id: string }>(items: T[], source: DataSource): T[] {
  let out = items;
  if (source.mode === "pick") {
    const byId = new Map(items.map((i) => [i.id, i]));
    out = source.ids.flatMap((id) => {
      const item = byId.get(id);
      return item ? [item] : [];
    });
  }
  return source.limit ? out.slice(0, source.limit) : out;
}

/** Digits only, in international form, for wa.me and tel: links (Egypt by default). */
export function dialNumber(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits.slice(1);
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return `20${digits.slice(1)}`;
  return digits;
}

export const whatsappHref = (number: string) => `https://wa.me/${dialNumber(number)}`;
export const telHref = (number: string) => `tel:+${dialNumber(number)}`;

export type { LText };
