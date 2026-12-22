import type { LinkItem } from "./fields";
import { SAMPLE_PAGES, type SamplePage } from "./sample-pages";
import { PALETTES } from "./palettes";
import type { L10n, RecordKind, Site, SiteDesign, SitePage, SiteSection } from "./types";
import { DEFAULT_TYPE } from "./typography";

/** Goes up when the saved JSON changes shape, with a step in UPGRADES (design.ts). */
export const SCHEMA_VERSION = 1;

const account = (screen: string) => (sample?: SamplePage) => [
  { ...sample?.account, component: "account", config: { ...sample?.account?.config, screen } },
];

/**
 * Pages every website has, because the system itself sends patients to them.
 * They can be redesigned, but not deleted or moved. Any other page is up to
 * the clinic. The account addresses are the ones the app already uses.
 */
export const REQUIRED_PAGES: {
  path: string;
  title: L10n;
  bare?: boolean;
  record?: RecordKind;
  /** Without a sample: how the page starts on a site that does not have it yet. */
  sections: (sample?: SamplePage) => SiteSection[];
}[] = [
  {
    path: "/",
    title: { ar: "الرئيسية", en: "Home" },
    sections: (sample) => sample?.sections.slice(1, -1) ?? [],
  },
  {
    path: "/book",
    title: { ar: "حجز موعد", en: "Book a visit" },
    sections: (sample) => [{ ...sample?.booking, component: "booking" }],
  },
  {
    path: "/services/*",
    title: { ar: "تفاصيل الخدمة", en: "Service" },
    record: "service",
    sections: () => [
      { component: "service-details" },
      {
        component: "doctors",
        variant: "slider",
        config: {
          heading: { ar: "من يقدم هذه الخدمة", en: "Who provides it" },
          intro: { ar: "", en: "" },
          background: { type: "tone", tone: "surface" },
        },
      },
      { component: "results" },
      { component: "faq", variant: "side" },
      { component: "cta", variant: "panel" },
    ],
  },
  {
    path: "/doctors/*",
    title: { ar: "تفاصيل الطبيب", en: "Doctor" },
    record: "doctor",
    sections: () => [
      { component: "doctor-details" },
      {
        component: "services",
        variant: "cards",
        config: {
          heading: { ar: "ما يقدمه الطبيب", en: "What this doctor provides" },
          intro: { ar: "", en: "" },
          tabs: false,
          background: { type: "tone", tone: "surface" },
        },
      },
      { component: "results" },
      { component: "reviews", variant: "cards" },
      { component: "cta", variant: "panel" },
    ],
  },
  {
    path: "/account",
    title: { ar: "حسابي", en: "My account" },
    sections: () => [{ component: "my-account" }],
  },
  {
    path: "/login",
    title: { ar: "تسجيل الدخول", en: "Sign in" },
    bare: true,
    sections: account("login"),
  },
  {
    path: "/register",
    title: { ar: "حساب جديد", en: "Create an account" },
    bare: true,
    sections: account("register"),
  },
  {
    path: "/verify-otp",
    title: { ar: "كود التأكيد", en: "Confirm the code" },
    bare: true,
    sections: account("verify"),
  },
  {
    path: "/forgot-password",
    title: { ar: "نسيت كلمة المرور", en: "Forgot password" },
    bare: true,
    sections: account("forgot"),
  },
  {
    path: "/reset-password",
    title: { ar: "كلمة مرور جديدة", en: "New password" },
    bare: true,
    sections: account("reset"),
  },
];

/** Ordinary pages the samples happen to have. Any of them can be deleted. */
const COMMON_PAGES: SitePage[] = [
  {
    id: "services",
    path: "/services",
    title: { ar: "الخدمات", en: "Services" },
    sections: [
      {
        component: "services",
        variant: "cards",
        config: { background: { type: "tone", tone: "page" }, initial: 9 },
      },
      {
        component: "faq",
        variant: "topics",
        config: { background: { type: "tone", tone: "surface" } },
      },
      { component: "cta", variant: "panel" },
    ],
  },
  {
    id: "doctors",
    path: "/doctors",
    title: { ar: "الأطباء", en: "Doctors" },
    sections: [
      { component: "doctors", variant: "directory" },
      { component: "reviews", variant: "cards" },
    ],
  },
  {
    id: "contact",
    path: "/contact",
    title: { ar: "الفروع والتواصل", en: "Branches and contact" },
    sections: [
      { component: "contact", variant: "picker" },
      {
        component: "faq",
        variant: "side",
        config: { background: { type: "tone", tone: "surface" } },
      },
    ],
  },
];

const linkTo = (page: Pick<SitePage, "path" | "title">): LinkItem => ({
  label: page.title,
  href: page.path,
});

const requiredPages = (sample?: SamplePage): SitePage[] =>
  REQUIRED_PAGES.map(({ sections, ...page }) => ({
    ...page,
    id: page.path === "/" ? "home" : page.path.slice(1).replace("/*", "-details"),
    required: true,
    sections: sections(sample),
  }));

/** Adds the required pages a design was saved without. */
export function ensureRequiredPages(design: SiteDesign): SiteDesign {
  const missing = requiredPages().filter((p) => !design.pages.some((x) => x.path === p.path));
  return missing.length ? { ...design, pages: [...design.pages, ...missing] } : design;
}

function toSite(sample: SamplePage): Site {
  const header = sample.sections[0];
  const footer = sample.sections.at(-1)!;
  const required = requiredPages(sample);
  const own = [...COMMON_PAGES, ...(sample.extraPages ?? [])];
  const links = [required[0], ...own].map(linkTo);
  return {
    id: sample.id,
    name: sample.name,
    description: sample.description,
    schemaVersion: SCHEMA_VERSION,
    theme: {
      palette: PALETTES.find((p) => p.id === sample.paletteId) ?? PALETTES[0],
      type: { ...DEFAULT_TYPE, pairId: sample.fontPairId },
      motion: "subtle",
      darkMode: { enabled: false },
      brand: { logo: null, logoDark: null, icon: null, shareImage: null },
    },
    booking: "page",
    header: { ...header, config: { ...header.config, links } },
    footer: { ...footer, config: { ...footer.config, links } },
    floating: { ...sample.floating, component: "floating" },
    chat: { ...sample.chat, component: "chat" },
    pages: [required[0], ...own, ...required.slice(1)],
    data: sample.data,
  };
}

export const SAMPLE_SITES: Site[] = SAMPLE_PAGES.map(toSite);

// ─── Editing a site ────────────────────────────────────────────────────────────

const menuOf = (site: SiteDesign) => (site.header.config?.links ?? []) as LinkItem[];

export const isInMenu = (site: SiteDesign, page: SitePage) =>
  menuOf(site).some((l) => l.href === page.path);

const withMenu = <S extends SiteDesign>(site: S, links: LinkItem[]): S => ({
  ...site,
  header: { ...site.header, config: { ...site.header.config, links } },
});

export const setInMenu = <S extends SiteDesign>(site: S, page: SitePage, on: boolean): S =>
  withMenu(
    site,
    on ? [...menuOf(site), linkTo(page)] : menuOf(site).filter((l) => l.href !== page.path)
  );

export const updatePage = <S extends SiteDesign>(
  site: S,
  id: string,
  change: (page: SitePage) => SitePage
): S => ({
  ...site,
  pages: site.pages.map((p) => (p.id === id ? change(p) : p)),
});

/** Renames a page, keeping the menu item in step when it still had the old name. */
export function renamePage<S extends SiteDesign>(site: S, id: string, title: L10n): S {
  const old = site.pages.find((p) => p.id === id)!;
  const links = menuOf(site).map((l) =>
    l.href === old.path && l.label.ar === old.title.ar && l.label.en === old.title.en
      ? { ...l, label: title }
      : l
  );
  return withMenu(
    updatePage(site, id, (p) => ({ ...p, title })),
    links
  );
}

/** Lower-case Latin words and dashes: an address people can read out and type. */
export const cleanPath = (text: string) =>
  "/" +
  text
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-/, "");

/** Addresses the app itself answers on a clinic's host. */
const RESERVED = [
  ...["admin", "doctor", "profile", "appointments", "platform", "dashboard", "set-password"],
  ...["api", "auth", "ar", "en", "landing", "website-samples", "preview"],
].map((word) => `/${word}`);

export function pathProblem(site: SiteDesign, id: string | null, path: string): string | null {
  if (path === "/" || path.endsWith("-")) return "اكتب عنوانًا بالإنجليزية، مثل about.";
  if (RESERVED.includes(path)) return "هذا العنوان يستخدمه النظام. اختر غيره.";
  if (site.pages.some((p) => p.path === path && p.id !== id)) return "توجد صفحة بهذا العنوان.";
  return null;
}

export const newPageId = () => `page-${Date.now().toString(36)}`;

export const removePage = <S extends SiteDesign>(site: S, page: SitePage): S =>
  setInMenu({ ...site, pages: site.pages.filter((p) => p.id !== page.id) }, page, false);

/** "/offers", or "/offers-2" when it is taken. */
export function freePath(site: SiteDesign, wanted: string): string {
  const taken = (path: string) => site.pages.some((p) => p.path === path);
  let path = wanted;
  for (let n = 2; taken(path); n++) path = `${wanted}-${n}`;
  return path;
}

/** Moves a page to another address, along with every link that points at it. */
export function movePage<S extends SiteDesign>(site: S, id: string, path: string): S {
  const old = site.pages.find((p) => p.id === id)!.path;
  const follow = <T>(part: T): T =>
    JSON.parse(JSON.stringify(part), (key, value) =>
      key.toLowerCase().endsWith("href") &&
      typeof value === "string" &&
      (value === old || value.startsWith(`${old}#`))
        ? path + value.slice(old.length)
        : value
    );
  return {
    ...site,
    header: follow(site.header),
    footer: follow(site.footer),
    floating: follow(site.floating),
    chat: follow(site.chat),
    pages: follow(site.pages).map((p) => (p.id === id ? { ...p, path } : p)),
  };
}
