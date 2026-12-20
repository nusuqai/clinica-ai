import type { SiteData } from "./types";

/**
 * Where a button or link goes, kept as one string so it stays plain data:
 *   "#faq"            a section of the open page
 *   "/doctors"        a page            "/doctors#faq"  a section of a page
 *   "https://…"       another website
 *   "whatsapp:text"   the clinic's WhatsApp with a ready message
 *   "call:"           the clinic's phone
 */
export type LinkKind = "section" | "page" | "external" | "whatsapp" | "call";

export function linkKind(href: string): LinkKind {
  if (href.startsWith("whatsapp:")) return "whatsapp";
  if (href.startsWith("call:")) return "call";
  if (href.startsWith("/")) return "page";
  if (href.startsWith("#") || !href) return "section";
  return "external";
}

/** The booking page with the doctor or service already chosen. */
export const bookLink = (choice: { doctor?: string; service?: string }) =>
  `/book?${new URLSearchParams(choice)}`;

export const whatsappLink = (message: string) => `whatsapp:${message}`;

/** The address a browser understands. null = the clinic has no such number. */
export function resolveHref(
  href: string,
  data: Pick<SiteData, "whatsapp" | "phone"> | null
): string | null {
  switch (linkKind(href)) {
    case "whatsapp": {
      if (!data?.whatsapp) return null;
      const message = href.slice("whatsapp:".length);
      return `https://wa.me/${data.whatsapp}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
    }
    case "call":
      return data?.phone ? `tel:${data.phone.replace(/\s/g, "")}` : null;
    case "external":
      // Only addresses that open a page: never "javascript:" and the like.
      return /^(https?:|mailto:|tel:)/i.test(href) ? href : `https://${href}`;
    default:
      return href;
  }
}

/** The page that answers for an anchor when the open page does not have it. */
export const ANCHOR_PAGE: Record<string, string> = {
  "#book": "/book",
  "#services": "/services",
  "#doctors": "/doctors",
  "#branches": "/contact",
  "#contact": "/contact",
  "#faq": "/contact",
};

/** Section anchors a link can point at. The ids are set by the components. */
export const SECTION_ANCHORS = [
  { value: "#book", label: "الحجز" },
  { value: "#services", label: "الخدمات" },
  { value: "#doctors", label: "الأطباء" },
  { value: "#packages", label: "الباقات" },
  { value: "#offers", label: "العروض" },
  { value: "#results", label: "قبل وبعد" },
  { value: "#gallery", label: "معرض الصور" },
  { value: "#reels", label: "الفيديوهات" },
  { value: "#reviews", label: "آراء المرضى" },
  { value: "#quiz", label: "التقييم" },
  { value: "#steps", label: "الخطوات" },
  { value: "#about", label: "من نحن" },
  { value: "#faq", label: "الأسئلة الشائعة" },
  { value: "#branches", label: "الفروع" },
  { value: "#contact", label: "التواصل" },
  { value: "#data", label: "قائمة البيانات" },
  { value: "#", label: "أعلى الصفحة" },
];
