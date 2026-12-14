import {
  siteDocument,
  type LText,
  type Locale,
  type SectionType,
  type SiteButton,
  type SiteDocument,
  type SiteSection,
  type SiteTheme,
  type Tone,
} from "./schema";
import { SECTIONS, sectionAllowed, type SiteClinicKind } from "./sections";

// Starter sites. A template is a whole site — theme, header, footer, sections
// in order, and default text in both languages — that a clinic's site starts
// from. Text may use the placeholders of lib/site/text.ts ({clinic}, {doctor},
// {specialty}), so a new site already reads as the clinic's own.

type Header = SiteDocument["header"]["variant"];
type Footer = SiteDocument["footer"]["variant"];

interface TemplateSection {
  type: SectionType;
  variant: string;
  tone?: Tone;
  /** Header link text; omitted = the section type's default, null = not in the header. */
  nav?: LText | null;
  props?: Record<string, unknown>;
}

export interface SiteTemplate {
  key: string;
  /** Editor label and description (the platform console is Arabic). */
  label: string;
  description: string;
  kinds: readonly SiteClinicKind[];
  theme: SiteTheme;
  motion: SiteDocument["settings"]["motion"];
  header: Header;
  footer: Footer;
  sections: TemplateSection[];
}

const t = (ar: string, en: string): LText => ({ ar, en });

const btn = (
  action: SiteButton["action"],
  style: SiteButton["style"],
  label?: LText,
  target?: string
) => ({ action, style, label: label ?? {}, ...(target && { target }) });

const BOOK = btn("book", "primary", t("احجز موعدك", "Book an appointment"));
const WHATSAPP = btn("whatsapp", "primary", t("راسلنا على واتساب", "Message us on WhatsApp"));
const CALL = btn("call", "secondary", t("اتصل بنا", "Call us"));

// ─── Atelier — aesthetic and laser centers ───────────────────────────────────

const atelier: SiteTemplate = {
  key: "atelier",
  label: "أتيليه",
  description:
    "لمراكز التجميل والليزر: خط عربي كلاسيكي، ألوان هادئة، وقائمة خدمات كقائمة أسعار مطبوعة.",
  kinds: ["CENTER"],
  theme: {
    mode: "light",
    colors: {
      background: "#F7F3F2",
      surface: "#FFFFFF",
      ink: "#3B2A35",
      heading: "#2E1127",
      primary: "#4A1D3F",
      accent: "#B3123F",
    },
    fontPair: "markazi-plex",
    radius: "sm",
    density: "airy",
    buttonShape: "soft",
  },
  motion: "expressive",
  header: "floating",
  footer: "wordmark",
  sections: [
    {
      type: "hero",
      variant: "index",
      props: {
        title: t("عناية متخصصة بالبشرة والجسم", "Specialised care for skin and body"),
        text: t(
          "تعرّف على خدماتنا وأسعارها، ثم احجز موعدك في الفرع الأقرب إليك خلال دقيقة.",
          "See our treatments and what they cost, then book at the location nearest to you in a minute."
        ),
        buttons: [
          BOOK,
          btn("section", "quiet", t("تصفّح الخدمات", "Browse treatments"), "services"),
        ],
      },
    },
    {
      type: "offers",
      variant: "tickets",
      nav: null,
      tone: "tint",
      props: {
        title: t("العروض السارية", "Current offers"),
        text: t(
          "أسعار خاصة لفترة محدودة على خدمات مختارة.",
          "Special prices on selected treatments, for a limited time."
        ),
      },
    },
    {
      type: "services",
      variant: "ledger",
      props: {
        title: t("الخدمات والأسعار", "Treatments and prices"),
        text: t(
          "كل خدمة بسعرها. اضغط «احجز» بجانب أي خدمة لتبدأ الحجز بها مباشرة.",
          "Every treatment with its price. Press “Book” beside one to start booking it."
        ),
      },
    },
    {
      type: "packages",
      variant: "tiers",
      tone: "surface",
      props: {
        title: t("الباقات", "Packages"),
        text: t(
          "جلسات تُدفع مرة واحدة وتُستخدم خلال مدة صلاحية الباقة.",
          "Sessions paid for once and used within the package’s validity."
        ),
      },
    },
    {
      type: "doctors",
      variant: "roster",
      nav: t("الفريق", "Team"),
      props: {
        title: t("فريقنا", "Our team"),
        text: t(
          "اختر من تفضّل المتابعة معه، واحجز معه مباشرة.",
          "Choose who you would like to see, and book with them directly."
        ),
      },
    },
    {
      type: "testimonials",
      variant: "quotes",
      nav: null,
      tone: "tint",
      props: { title: t("آراء من زارونا", "From people who visited us") },
    },
    {
      type: "branches",
      variant: "finder",
      props: { title: t("الفروع ومواعيد العمل", "Locations and opening hours") },
    },
    {
      type: "faq",
      variant: "split",
      tone: "surface",
      props: {
        title: t("أسئلة تتكرر", "Questions we hear often"),
        text: t(
          "إن لم تجد إجابتك هنا، اسألنا من نافذة المحادثة.",
          "If your answer is not here, ask us in the chat."
        ),
      },
    },
    {
      type: "booking",
      variant: "studio",
      nav: null,
      tone: "tint",
      props: {
        title: t("احجز موعدك", "Book your appointment"),
        text: t(
          "اختر من تحجز معه، ثم اليوم والموعد المناسب لك.",
          "Choose who to book with, then the day and time that suit you."
        ),
      },
    },
    {
      type: "cta",
      variant: "band",
      props: {
        title: t("لديك سؤال قبل الحجز؟", "A question before you book?"),
        text: t(
          "راسلنا أو اتصل بنا، ويردّ عليك فريقنا.",
          "Message or call us, and our team will answer."
        ),
        buttons: [WHATSAPP, CALL],
      },
    },
  ],
};

// ─── Directory — multi-specialty medical centers ─────────────────────────────

const directory: SiteTemplate = {
  key: "directory",
  label: "الدليل",
  description: "للمراكز متعددة التخصصات: لوحة تخصصات كلوحة الاستقبال، أطباء بالتخصص، وألوان واضحة.",
  kinds: ["CENTER"],
  theme: {
    mode: "light",
    colors: {
      background: "#F4F6F1",
      surface: "#FFFFFF",
      ink: "#22312D",
      heading: "#0B3A34",
      primary: "#0E4B43",
      accent: "#EDA712",
    },
    fontPair: "alexandria-plex",
    radius: "md",
    density: "regular",
    buttonShape: "soft",
  },
  motion: "subtle",
  header: "bar",
  footer: "columns",
  sections: [
    {
      type: "hero",
      variant: "directory",
      props: {
        title: t("عيادات متخصصة تحت سقف واحد", "Specialist clinics under one roof"),
        text: t(
          "اختر التخصص، تعرّف على الأطباء، واحجز موعدك أونلاين دون انتظار على الهاتف.",
          "Choose a specialty, meet the doctors, and book online without waiting on the phone."
        ),
        buttons: [
          BOOK,
          btn("section", "secondary", t("تعرّف على الأطباء", "Meet the doctors"), "doctors"),
        ],
      },
    },
    { type: "stats", variant: "strip", tone: "inverse" },
    {
      type: "specialties",
      variant: "board",
      nav: t("التخصصات", "Specialties"),
      props: {
        title: t("التخصصات", "Specialties"),
        text: t("اختر التخصص لعرض أطبائه.", "Choose a specialty to see its doctors."),
      },
    },
    {
      type: "doctors",
      variant: "grid",
      tone: "surface",
      props: {
        title: t("الأطباء", "Doctors"),
        text: t(
          "ابحث بالتخصص، واحجز مع الطبيب مباشرة.",
          "Filter by specialty, and book with a doctor directly."
        ),
      },
    },
    {
      type: "services",
      variant: "tabs",
      props: { title: t("الخدمات والأسعار", "Services and prices") },
    },
    {
      type: "offers",
      variant: "band",
      nav: null,
      tone: "tint",
      props: { title: t("العروض السارية", "Current offers") },
    },
    {
      type: "packages",
      variant: "tiers",
      nav: null,
      props: {
        title: t("الباقات", "Packages"),
        text: t(
          "جلسات تُدفع مرة واحدة وتُستخدم خلال مدة صلاحية الباقة.",
          "Sessions paid for once and used within the package’s validity."
        ),
      },
    },
    {
      type: "testimonials",
      variant: "wall",
      nav: null,
      tone: "surface",
      props: { title: t("آراء المرضى", "What patients say") },
    },
    {
      type: "branches",
      variant: "cards",
      props: { title: t("الفروع ومواعيد العمل", "Locations and opening hours") },
    },
    {
      type: "faq",
      variant: "accordion",
      tone: "surface",
      props: { title: t("الأسئلة الشائعة", "Frequently asked questions") },
    },
    {
      type: "booking",
      variant: "studio",
      nav: null,
      tone: "tint",
      props: {
        title: t("احجز موعدك", "Book your appointment"),
        text: t(
          "اختر الطبيب، ثم اليوم والموعد المناسب لك.",
          "Choose a doctor, then the day and time that suit you."
        ),
      },
    },
    {
      type: "cta",
      variant: "card",
      props: {
        title: t("تحتاج مساعدة في اختيار التخصص؟", "Not sure which specialty you need?"),
        text: t(
          "راسلنا أو اتصل بنا، ونوجّهك إلى الطبيب المناسب.",
          "Message or call us and we will point you to the right doctor."
        ),
        buttons: [WHATSAPP, CALL],
      },
    },
  ],
};

// ─── Consultant — a senior doctor's private practice ─────────────────────────

const consultant: SiteTemplate = {
  key: "consultant",
  label: "الاستشاري",
  description: "لعيادة طبيب استشاري: خلفية داكنة، اسم الطبيب في الصدارة، ومؤهلاته كخط زمني.",
  kinds: ["SOLO_DOCTOR"],
  theme: {
    mode: "dark",
    colors: {
      background: "#0E1A21",
      surface: "#16262F",
      ink: "#D9E2E7",
      heading: "#F4EFE6",
      primary: "#E9DCC3",
      accent: "#C8A15A",
    },
    fontPair: "readex-naskh",
    radius: "none",
    density: "airy",
    buttonShape: "square",
  },
  motion: "expressive",
  header: "stacked",
  footer: "minimal",
  sections: [
    {
      type: "hero",
      variant: "portrait",
      props: {
        title: t("{doctor}", "{doctor}"),
        text: t(
          "الكشف والمتابعة بموعد مسبق. احجز موعدك أونلاين واختر الوقت المناسب لك.",
          "Consultations and follow-up by appointment. Book online and choose the time that suits you."
        ),
        buttons: [
          btn("book", "primary", t("احجز موعد كشف", "Book a consultation")),
          btn("section", "quiet", t("عن الطبيب", "About the doctor"), "about"),
        ],
      },
    },
    {
      type: "about",
      variant: "split",
      tone: "surface",
      nav: t("عن الطبيب", "About"),
      props: { title: t("عن الطبيب", "About the doctor") },
    },
    {
      type: "credentials",
      variant: "timeline",
      props: { title: t("المؤهلات والخبرات", "Qualifications and expertise") },
    },
    {
      type: "services",
      variant: "ledger",
      tone: "surface",
      props: { title: t("الخدمات والكشف", "Services and consultations") },
    },
    { type: "stats", variant: "figures" },
    {
      type: "testimonials",
      variant: "quotes",
      nav: null,
      tone: "surface",
      props: { title: t("كلمات من المرضى", "In patients’ words") },
    },
    {
      type: "branches",
      variant: "cards",
      nav: t("العيادة", "The clinic"),
      props: { title: t("العيادة ومواعيد العمل", "The clinic and its hours") },
    },
    {
      type: "faq",
      variant: "accordion",
      nav: null,
      tone: "surface",
      props: { title: t("قبل زيارتك", "Before your visit") },
    },
    {
      type: "booking",
      variant: "studio",
      nav: null,
      tone: "tint",
      props: {
        title: t("احجز موعدك", "Book your appointment"),
        text: t("اختر اليوم والموعد المناسب لك.", "Choose the day and time that suit you."),
      },
    },
  ],
};

// ─── Neighbourhood — a family doctor's local clinic ──────────────────────────

const neighbourhood: SiteTemplate = {
  key: "neighbourhood",
  label: "عيادة الحي",
  description:
    "لعيادة قريبة من الناس: بطاقة موعد بمواعيد العمل والعنوان في أول الصفحة، وألوان ودودة.",
  kinds: ["SOLO_DOCTOR"],
  theme: {
    mode: "light",
    colors: {
      background: "#EEF3FB",
      surface: "#FFFFFF",
      ink: "#1D2B53",
      heading: "#16224A",
      primary: "#2F4BA0",
      accent: "#E2553D",
    },
    fontPair: "baloo-rubik",
    radius: "xl",
    density: "regular",
    buttonShape: "pill",
  },
  motion: "subtle",
  header: "bar",
  footer: "columns",
  sections: [
    {
      type: "hero",
      variant: "slip",
      props: {
        kicker: t("{doctor}", "{doctor}"),
        title: t("أهلاً بك في {clinic}", "Welcome to {clinic}"),
        text: t(
          "احجز موعدك أونلاين، واعرف مواعيد العيادة وعنوانها قبل أن تتحرك من بيتك.",
          "Book online, and check the clinic’s hours and address before you leave home."
        ),
        buttons: [BOOK, btn("whatsapp", "secondary", t("واتساب", "WhatsApp"))],
      },
    },
    {
      type: "services",
      variant: "cards",
      tone: "surface",
      props: { title: t("الخدمات", "Services") },
    },
    {
      type: "about",
      variant: "statement",
      nav: t("عن الطبيب", "About"),
      props: { title: t("عن الطبيب", "About the doctor") },
    },
    {
      type: "credentials",
      variant: "columns",
      tone: "tint",
      nav: null,
      props: { title: t("المؤهلات ومجالات الخبرة", "Qualifications and areas of expertise") },
    },
    { type: "stats", variant: "strip", tone: "inverse" },
    {
      type: "testimonials",
      variant: "wall",
      nav: null,
      props: { title: t("آراء المرضى", "What patients say") },
    },
    {
      type: "faq",
      variant: "split",
      tone: "surface",
      props: { title: t("أسئلة تتكرر", "Questions we hear often") },
    },
    {
      type: "branches",
      variant: "finder",
      nav: t("العنوان", "Find us"),
      props: { title: t("العنوان ومواعيد العمل", "Address and opening hours") },
    },
    {
      type: "booking",
      variant: "studio",
      nav: null,
      tone: "tint",
      props: {
        title: t("احجز موعدك", "Book your appointment"),
        text: t("اختر اليوم والموعد المناسب لك.", "Choose the day and time that suit you."),
      },
    },
    {
      type: "cta",
      variant: "card",
      props: {
        title: t("تحتاج مساعدة في الحجز؟", "Need help booking?"),
        text: t(
          "راسلنا أو اتصل بالعيادة، ونحجز لك الموعد.",
          "Message or call the clinic and we will book it for you."
        ),
        buttons: [WHATSAPP, CALL],
      },
    },
  ],
};

export const TEMPLATES: readonly SiteTemplate[] = [atelier, directory, consultant, neighbourhood];

export const templateFor = (key: string) => TEMPLATES.find((tpl) => tpl.key === key) ?? null;

export const templatesFor = (kind: SiteClinicKind) =>
  TEMPLATES.filter((tpl) => tpl.kinds.includes(kind));

/** The section's anchor: its type, numbered when the page already has one. */
function sectionId(type: SectionType, taken: Set<string>): string {
  const base = type === "booking" ? "book" : type;
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

function buildSections(template: SiteTemplate, kind: SiteClinicKind): SiteSection[] {
  const taken = new Set<string>();
  return template.sections
    .filter((s) => sectionAllowed(s.type, kind))
    .map((s) => ({
      id: sectionId(s.type, taken),
      type: s.type,
      variant: s.variant,
      hidden: false,
      tone: s.tone ?? "canvas",
      reveal: "inherit" as const,
      navLabel: s.nav === null ? {} : (s.nav ?? SECTIONS[s.type].nav ?? {}),
      props: s.props ?? {},
    }));
}

/** A new site from a template, in the given language(s). */
export function buildDocument(
  templateKey: string,
  clinic: { kind: SiteClinicKind },
  locales: { default: Locale; enabled: Locale[] } = { default: "ar", enabled: ["ar"] }
): SiteDocument {
  const template = templateFor(templateKey) ?? templatesFor(clinic.kind)[0] ?? TEMPLATES[0];
  return siteDocument.parse({
    v: 1,
    templateKey: template.key,
    locales,
    theme: template.theme,
    settings: { showPrices: true, motion: template.motion },
    header: { variant: template.header, cta: null },
    sections: buildSections(template, clinic.kind),
    footer: { variant: template.footer, note: {} },
  });
}

/**
 * Switches a site to another template and keeps what was written: every
 * section the site already has keeps its content, visibility and header label,
 * and takes the new template's layout, tone and position. Sections the new
 * template does not have are kept, before the booking block.
 */
export function applyTemplate(
  doc: SiteDocument,
  templateKey: string,
  clinic: { kind: SiteClinicKind }
): SiteDocument {
  const template = templateFor(templateKey);
  if (!template) return doc;
  const fresh = buildSections(template, clinic.kind);
  const left = [...doc.sections];
  // Every id the site already uses stays reserved, so a new section never takes one.
  const taken = new Set(doc.sections.map((s) => s.id));
  const merged: SiteSection[] = fresh.map((section) => {
    const at = left.findIndex((s) => s.type === section.type);
    if (at === -1) return { ...section, id: sectionId(section.type, taken) };
    const [old] = left.splice(at, 1);
    return {
      ...section,
      id: old.id,
      hidden: old.hidden,
      navLabel: old.navLabel,
      props: { ...section.props, ...old.props },
    };
  });
  const extras = left;
  const bookingAt = merged.findIndex((s) => s.type === "booking");
  const sections =
    bookingAt === -1
      ? [...merged, ...extras]
      : [...merged.slice(0, bookingAt), ...extras, ...merged.slice(bookingAt)];
  return siteDocument.parse({
    ...doc,
    templateKey: template.key,
    theme: template.theme,
    settings: { ...doc.settings, motion: template.motion },
    header: { ...doc.header, variant: template.header },
    footer: { ...doc.footer, variant: template.footer },
    sections,
  });
}
