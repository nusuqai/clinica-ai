import { resolveHref, whatsappLink } from "./links";
import type { L10n, Locale, SiteData } from "./types";

/**
 * Ways to reach the clinic, for the floating buttons. Most need nothing typed:
 * the number or address comes from the clinic's own data.
 */
export type ChannelType =
  | "whatsapp"
  | "call"
  | "book"
  | "map"
  | "facebook"
  | "messenger"
  | "instagram"
  | "tiktok"
  | "youtube"
  | "email"
  | "top"
  | "link";

export interface Channel {
  type: ChannelType;
  /** Empty = the channel's usual name. */
  label: L10n;
  /** A number or address of its own; empty = the clinic's. */
  value: string;
  /** Text the visitor finds ready in WhatsApp. */
  message: L10n;
  /** Destination of a "link" button. */
  href: string;
}

interface ChannelInfo {
  name: L10n;
  /**
   * The app's own colour, deep enough for a white icon. null = the palette.
   * Used only when the site asks for app colours.
   */
  color: string | null;
  /** What can be typed for this channel; absent = nothing to type. */
  input?: { label: string; placeholder: string };
  /** The same button can be there twice (two branches, two links). */
  repeat?: boolean;
}

export const CHANNELS: Record<ChannelType, ChannelInfo> = {
  whatsapp: {
    name: { ar: "واتساب", en: "WhatsApp" },
    color: "#0f7a5c",
    input: { label: "رقم واتساب", placeholder: "01000000000" },
    repeat: true,
  },
  call: {
    name: { ar: "اتصل بنا", en: "Call us" },
    color: null,
    input: { label: "رقم الهاتف", placeholder: "01000000000" },
    repeat: true,
  },
  book: { name: { ar: "احجز موعدك", en: "Book a visit" }, color: null },
  map: {
    name: { ar: "موقعنا", en: "Find us" },
    color: null,
    input: { label: "رابط الخريطة", placeholder: "https://maps.google.com/…" },
    repeat: true,
  },
  facebook: {
    name: { ar: "فيسبوك", en: "Facebook" },
    color: "#1262d3",
    input: { label: "رابط الصفحة", placeholder: "https://facebook.com/…" },
  },
  messenger: {
    name: { ar: "ماسنجر", en: "Messenger" },
    color: "#6a3df0",
    input: { label: "رابط ماسنجر", placeholder: "https://m.me/…" },
  },
  instagram: {
    name: { ar: "إنستجرام", en: "Instagram" },
    color: "#c02d78",
    input: { label: "رابط الحساب", placeholder: "https://instagram.com/…" },
  },
  tiktok: {
    name: { ar: "تيك توك", en: "TikTok" },
    color: "#161823",
    input: { label: "رابط الحساب", placeholder: "https://tiktok.com/@…" },
  },
  youtube: {
    name: { ar: "يوتيوب", en: "YouTube" },
    color: "#cc1016",
    input: { label: "رابط القناة", placeholder: "https://youtube.com/@…" },
  },
  email: {
    name: { ar: "البريد الإلكتروني", en: "Email" },
    color: null,
    input: { label: "البريد الإلكتروني", placeholder: "name@example.com" },
  },
  top: { name: { ar: "أعلى الصفحة", en: "Back to top" }, color: null },
  link: { name: { ar: "رابط آخر", en: "Link" }, color: null, repeat: true },
};
export const CHANNEL_TYPES = Object.keys(CHANNELS) as ChannelType[];

export const newChannel = (type: ChannelType): Channel => ({
  type,
  label: { ar: "", en: "" },
  value: "",
  message: { ar: "", en: "" },
  href: "#contact",
});

const latinDigits = (typed: string) =>
  typed.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/** wa.me wants the country code and digits only: 0100… becomes 20100… */
const whatsappNumber = (typed: string) =>
  latinDigits(typed)
    .replace(/\D/g, "")
    .replace(/^00/, "")
    .replace(/^0(1\d{9})$/, "20$1");

/** Where the button goes. null = nothing typed and the clinic has none either. */
export function channelHref(
  { type, value, message, href }: Channel,
  data: SiteData,
  locale: Locale
): string | null {
  const own = value.trim();
  switch (type) {
    case "whatsapp":
      return resolveHref(whatsappLink(message[locale] || message.ar), {
        phone: null,
        whatsapp: own ? whatsappNumber(own) : data.whatsapp,
      });
    case "call":
      return resolveHref("call:", {
        whatsapp: null,
        phone: own ? latinDigits(own).replace(/[^\d+]/g, "") : data.phone,
      });
    case "book":
      return "#book";
    case "top":
      return "#";
    case "email": {
      const address = own || data.email;
      return address ? `mailto:${address}` : null;
    }
    case "map":
      return own ? resolveHref(own, null) : (data.branches[0]?.mapsUrl ?? null);
    case "link":
      return href && href !== "https://" ? resolveHref(href, data) : null;
    default: {
      const address = own || data.socials.find((s) => s.platform === type)?.url;
      return address ? resolveHref(address, null) : null;
    }
  }
}
