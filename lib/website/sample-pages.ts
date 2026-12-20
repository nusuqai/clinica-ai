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
    sections: [
      { component: "header-directory" },
      { component: "hero-finder" },
      { component: "trust-ticker" },
      { component: "services-panels" },
      { component: "assess-quiz" },
      { component: "doctors-directory", config: { background: { type: "tone", tone: "page" } } },
      {
        component: "stats-numbers",
        config: { layout: "rings", background: { type: "tone", tone: "surface" } },
      },
      { component: "trust-insurance", config: { background: { type: "tone", tone: "page" } } },
      { component: "offers-tickets" },
      { component: "footer-branches", config: { background: { type: "tone", tone: "primary" } } },
    ],
    extraPages: [
      {
        id: "about",
        path: "/about",
        title: { ar: "من نحن", en: "About us" },
        sections: [
          {
            component: "about-profile",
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
          { component: "steps-flow", config: { background: { type: "tone", tone: "surface" } } },
          { component: "media-gallery", config: { layout: "slider", shape: "landscape" } },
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
    sections: [
      { component: "header-floating" },
      { component: "hero-case", config: { paddingY: 136 } },
      {
        component: "services-showcase",
        config: {
          layout: "photos",
          initial: 4,
          tabs: false,
          buttonTo: "whatsapp",
          background: { type: "tone", tone: "page" },
        },
      },
      {
        component: "results-cases",
        config: {
          layout: "focus",
          filter: false,
          background: { type: "tone", tone: "gradient-deep" },
        },
      },
      { component: "media-reels" },
      {
        component: "offers-packages",
        config: { background: { type: "tone", tone: "gradient-soft" } },
      },
      {
        component: "reviews-slider",
        config: { layout: "stream", align: "center", background: { type: "tone", tone: "page" } },
      },
      { component: "footer-invitation" },
    ],
    extraPages: [
      {
        id: "results",
        path: "/results",
        title: { ar: "النتائج", en: "Results" },
        sections: [
          { component: "results-cases", config: { layout: "grid", compare: "tap" } },
          { component: "reviews-wall", config: { background: { type: "tone", tone: "muted" } } },
          { component: "help-cta" },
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
    sections: [
      { component: "header-centered" },
      {
        component: "hero-stage",
        config: {
          composition: "edge",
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
        component: "about-profile",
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
        component: "services-menu",
        config: {
          grouping: "list",
          maxWidth: 860,
          align: "center",
          background: { type: "tone", tone: "surface" },
        },
      },
      { component: "reviews-single", config: { background: { type: "tone", tone: "page" } } },
      {
        component: "help-faq",
        config: { layout: "stacked", maxWidth: 860, background: { type: "tone", tone: "surface" } },
      },
      { component: "footer-map" },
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
    sections: [
      { component: "header-info-bar" },
      {
        component: "hero-stage",
        config: {
          composition: "card",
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
        component: "services-tiles",
        config: {
          background: { type: "tone", tone: "surface" },
          featureImage: null,
          featureBackground: { type: "tone", tone: "accent" },
        },
      },
      { component: "trust-steps", config: { background: { type: "tone", tone: "page" } } },
      {
        component: "doctors-cards",
        config: { columns: 3, background: { type: "tone", tone: "surface" } },
      },
      {
        component: "stats-numbers",
        config: { layout: "lead", background: { type: "tone", tone: "primary" } },
      },
      {
        component: "reviews-slider",
        config: {
          layout: "deck",
          align: "center",
          background: { type: "tone", tone: "gradient-soft" },
        },
      },
      { component: "help-cta", config: { image: "/landing/hero-suite.jpg" } },
      { component: "footer-sitemap" },
    ],
  },
];
