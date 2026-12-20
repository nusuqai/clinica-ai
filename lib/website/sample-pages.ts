import { SAMPLE_SITE } from "./sample-data";
import type { L10n, SiteData, SitePage, SiteSection } from "./types";

/**
 * Whole websites assembled from the catalogue, for four invented clinics. Each
 * is data only: a theme, and pages of sections with what differs from their
 * defaults, which is also the shape an AI will produce.
 */
export interface SamplePage {
  id: string;
  name: string;
  description: string;
  paletteId: string;
  fontPairId: string;
  /** The home page, with the shared header first and the footer last. */
  sections: SiteSection[];
  /** Pages of its own, besides the ones every site has. */
  extraPages?: SitePage[];
  /** How this site sets its floating contact buttons. */
  floating?: Omit<SiteSection, "component">;
  /** …and the assistant. */
  chat?: Omit<SiteSection, "component">;
  /** The look of its account screens. */
  account?: Omit<SiteSection, "component">;
  booking?: Omit<SiteSection, "component">;
  data: SiteData;
}

/** The sample clinic narrowed down. Specialties keep the order given. */
function clinic(
  name: L10n,
  tagline: L10n,
  specialtyIds: string[],
  branchCount: number,
  doctorIds: string[],
  reviewIds: string[]
): SiteData {
  const branches = SAMPLE_SITE.branches.slice(0, branchCount);
  const open = new Set(branches.map((b) => b.id));
  return {
    ...SAMPLE_SITE,
    name,
    tagline,
    branches,
    specialties: specialtyIds.flatMap((id) => SAMPLE_SITE.specialties.filter((s) => s.id === id)),
    reviews: SAMPLE_SITE.reviews.filter((r) => reviewIds.includes(r.id)),
    services: SAMPLE_SITE.services.filter((s) => specialtyIds.includes(s.specialtyId)),
    doctors: SAMPLE_SITE.doctors
      .filter((d) => doctorIds.includes(d.id))
      .map((d) => ({ ...d, branchIds: d.branchIds.filter((id) => open.has(id)) })),
  };
}

export const SAMPLE_PAGES: SamplePage[] = [
  {
    id: "center",
    name: "مركز متعدد التخصصات",
    description: "هدفه أن يصل المريض للقسم والطبيب الصحيح بأقل خطوات.",
    paletteId: "nile-navy",
    fontPairId: "alexandria-almarai",
    data: SAMPLE_SITE,
    floating: {
      variant: "menu",
    },
    booking: { variant: "side" },
    sections: [
      {
        component: "header",
        variant: "directory",
        config: { navGap: 16, showLocale: true, maxWidth: 1320 },
      },
      { component: "hero", variant: "finder" },
      { component: "ticker", variant: "small" },
      { component: "services", variant: "specialties" },
      { component: "quiz", variant: "split" },
      {
        component: "doctors",
        variant: "directory",
        config: { background: { type: "tone", tone: "page" } },
      },
      {
        component: "numbers",
        variant: "rings",
        config: { background: { type: "tone", tone: "surface" } },
      },
      {
        component: "data",
        variant: "logos",
        config: { background: { type: "tone", tone: "page" } },
      },
      { component: "offers", variant: "two" },
      {
        component: "footer",
        variant: "branches",
        config: { background: { type: "tone", tone: "primary" } },
      },
    ],
    extraPages: [
      {
        id: "about",
        path: "/about",
        title: { ar: "من نحن", en: "About us" },
        sections: [
          {
            component: "about",
            variant: "doctor",
            config: {
              frame: "plain",
              flip: true,
              image: "/landing/hero-suite.jpg",
              secondImage: "/landing/doctor-female.jpg",
              badge: { ar: "قصتنا", en: "Our story" },
              heading: { ar: "بدأنا بغرفة كشف واحدة", en: "We started with one room" },
              text: {
                ar: "كبرنا لأن مرضانا عادوا ومعهم أهلهم. اليوم ثلاثة فروع بنفس الطريقة: كشف هادئ وسعر مكتوب.",
                en: "We grew because patients came back with their families. Today we are three branches, run the same way.",
              },
              credentials: [],
            },
          },
          {
            component: "steps",
            variant: "story",
            config: { background: { type: "tone", tone: "surface" } },
          },
          { component: "gallery", variant: "slider", config: { shape: "landscape" } },
        ],
      },
    ],
  },
  {
    id: "beauty",
    name: "عيادة تجميل",
    description: "الصورة والنتيجة أولًا، والأسعار واضحة، ونهاية تدعو للحجز.",
    paletteId: "damask-rose",
    fontPairId: "messiri-almarai",
    data: clinic(
      { ar: "عيادة ليان", en: "Layan Clinic" },
      { ar: "جلدية وتجميل أسنان", en: "Dermatology and cosmetic dentistry" },
      ["derma", "dental"],
      2,
      ["sara", "karim"],
      ["r1", "r4"]
    ),
    chat: { variant: "edge" },
    account: { variant: "photo" },
    sections: [
      { component: "header", variant: "floating" },
      { component: "hero", variant: "wide", config: { paddingY: 136 } },
      {
        component: "services",
        variant: "photos",
        config: {
          initial: 4,
          tabs: false,
          buttonTo: "whatsapp",
          background: { type: "tone", tone: "page" },
        },
      },
      {
        component: "results",
        variant: "focus",
        config: {
          filter: false,
          background: { type: "tone", tone: "gradient-deep" },
        },
      },
      { component: "reels", variant: "fan" },
      {
        component: "packages",
        variant: "highlight",
        config: { background: { type: "tone", tone: "gradient-soft" } },
      },
      {
        component: "reviews",
        variant: "stream",
        config: { align: "center", background: { type: "tone", tone: "page" } },
      },
      { component: "footer", variant: "invitation" },
    ],
    extraPages: [
      {
        id: "results",
        path: "/results",
        title: { ar: "النتائج", en: "Results" },
        sections: [
          { component: "results", variant: "grid", config: { compare: "tap" } },
          {
            component: "reviews",
            variant: "wall",
            config: { background: { type: "tone", tone: "muted" } },
          },
          { component: "cta", variant: "panel" },
        ],
      },
    ],
  },
  {
    id: "solo",
    name: "عيادة طبيب واحد",
    description: "الطبيب هو الموقع: اسمه، كلامه، وأسعاره. قصير وشخصي.",
    paletteId: "cocoa-copper",
    fontPairId: "naskh-noto",
    data: clinic(
      { ar: "عيادة د. سارة محمود", en: "Dr. Sara Mahmoud Clinic" },
      { ar: "جلدية وتجميل", en: "Dermatology" },
      ["derma"],
      1,
      ["sara"],
      ["r1"]
    ),
    floating: {
      variant: "chat",
    },
    chat: { hidden: true },
    account: { variant: "card" },
    booking: { variant: "single" },
    sections: [
      { component: "header", variant: "full-menu" },
      {
        component: "hero",
        variant: "edge",
        config: {
          parts: ["badge", "heading", "text", "actions"],
          badge: { ar: "د. سارة محمود", en: "Dr. Sara Mahmoud" },
          heading: {
            ar: "بشرتك تستحق\nطبيبًا يسمعك",
            en: "Your skin deserves\na doctor who listens",
          },
          text: {
            ar: "كشف هادئ، وتشخيص واضح، وخطة على قدر احتياجك فقط.",
            en: "An unhurried visit, a clear diagnosis, and only the treatment you need.",
          },
          headingSize: "huge",
          notes: [],
          background: { type: "tone", tone: "surface" },
        },
      },
      {
        component: "about",
        variant: "doctor",
        config: {
          background: { type: "tone", tone: "page" },
          image: "/landing/doctor-female.jpg",
          frame: "circle",
          heading: { ar: "د. سارة محمود", en: "Dr. Sara Mahmoud" },
          credentials: [
            { label: { ar: "استشاري الجلدية والتجميل", en: "Consultant dermatologist" } },
            { label: { ar: "ماجستير الأمراض الجلدية", en: "Master's in dermatology" } },
          ],
        },
      },
      {
        component: "services",
        variant: "menu-list",
        config: {
          maxWidth: 860,
          align: "center",
          background: { type: "tone", tone: "surface" },
        },
      },
      {
        component: "reviews",
        variant: "single",
        config: { background: { type: "tone", tone: "page" } },
      },
      {
        component: "faq",
        variant: "stacked",
        config: { background: { type: "tone", tone: "surface" } },
      },
      { component: "footer", variant: "map" },
    ],
  },
  {
    id: "family",
    name: "عيادة العائلة والأطفال",
    description: "ودود ومشرق، يشرح الزيارة ويعرّف بالفريق قبل أي شيء.",
    paletteId: "play-day",
    fontPairId: "baloo-tajawal",
    data: clinic(
      { ar: "عيادات بيتنا", en: "Beitna Clinics" },
      { ar: "طب الأسرة والأطفال", en: "Family and child care" },
      ["kids", "dental", "bones", "ent", "internal"],
      3,
      ["mona", "karim", "hany"],
      ["r2", "r3", "r4", "r5"]
    ),
    floating: {
      variant: "bar",
    },
    chat: { variant: "pill" },
    sections: [
      { component: "header", variant: "info-bar" },
      {
        component: "hero",
        variant: "card",
        config: {
          image: "/landing/doctor-male.jpg",
          parts: ["heading", "text", "actions", "chips"],
          heading: { ar: "رعاية تكبر\nمع طفلك", en: "Care that grows\nwith your child" },
          text: {
            ar: "من أول تطعيم حتى سن المدرسة، ملف واحد وطبيب يعرفه.",
            en: "From the first vaccine to school age: one file and a doctor who knows them.",
          },
        },
      },
      {
        component: "services",
        variant: "tiles",
        config: {
          background: { type: "tone", tone: "surface" },
          featureImage: null,
          featureBackground: { type: "tone", tone: "accent" },
        },
      },
      {
        component: "steps",
        variant: "steps",
        config: { background: { type: "tone", tone: "page" } },
      },
      {
        component: "doctors",
        variant: "grid",
        config: { columns: 3, background: { type: "tone", tone: "surface" } },
      },
      {
        component: "numbers",
        variant: "lead",
        config: { background: { type: "tone", tone: "primary" } },
      },
      {
        component: "reviews",
        variant: "deck",
        config: {
          align: "center",
          background: { type: "tone", tone: "gradient-soft" },
        },
      },
      { component: "cta", variant: "photo" },
      { component: "footer", variant: "sitemap" },
    ],
  },
];
