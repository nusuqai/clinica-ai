import type { LinkItem } from "./fields";
import { SAMPLE_PAGES, type SamplePage } from "./sample-pages";
import type { L10n, Site, SitePage, SiteSection } from "./types";

const account = (screen: string) => (sample: SamplePage) => [
  { ...sample.account, component: "account", config: { ...sample.account?.config, screen } },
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
  sections: (sample: SamplePage) => SiteSection[];
}[] = [
  {
    path: "/",
    title: { ar: "الرئيسية", en: "Home" },
    sections: (sample) => sample.sections.slice(1, -1),
  },
  {
    path: "/book",
    title: { ar: "حجز موعد", en: "Book a visit" },
    sections: (sample) => [{ ...sample.booking, component: "booking" }],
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

function toSite(sample: SamplePage): Site {
  const header = sample.sections[0];
  const footer = sample.sections.at(-1)!;
  const required = REQUIRED_PAGES.map(({ sections, ...page }) => ({
    ...page,
    id: page.path === "/" ? "home" : page.path.slice(1),
    required: true,
    sections: sections(sample),
  }));
  const own = [...COMMON_PAGES, ...(sample.extraPages ?? [])];
  const links = [required[0], ...own].map(linkTo);
  return {
    id: sample.id,
    name: sample.name,
    description: sample.description,
    paletteId: sample.paletteId,
    fontPairId: sample.fontPairId,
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

const menuOf = (site: Site) => (site.header.config?.links ?? []) as LinkItem[];

export const isInMenu = (site: Site, page: SitePage) =>
  menuOf(site).some((l) => l.href === page.path);

const withMenu = (site: Site, links: LinkItem[]): Site => ({
  ...site,
  header: { ...site.header, config: { ...site.header.config, links } },
});

export const setInMenu = (site: Site, page: SitePage, on: boolean): Site =>
  withMenu(
    site,
    on ? [...menuOf(site), linkTo(page)] : menuOf(site).filter((l) => l.href !== page.path)
  );

export const updatePage = (site: Site, id: string, change: (page: SitePage) => SitePage): Site => ({
  ...site,
  pages: site.pages.map((p) => (p.id === id ? change(p) : p)),
});

/** Renames a page, keeping the menu item in step when it still had the old name. */
export function renamePage(site: Site, id: string, title: L10n): Site {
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

export function pathProblem(site: Site, id: string | null, path: string): string | null {
  if (path === "/" || path.endsWith("-")) return "اكتب عنوانًا بالإنجليزية، مثل about.";
  if (site.pages.some((p) => p.path === path && p.id !== id)) return "توجد صفحة بهذا العنوان.";
  return null;
}

export const newPageId = () => `page-${Date.now().toString(36)}`;

export const removePage = (site: Site, page: SitePage): Site =>
  setInMenu({ ...site, pages: site.pages.filter((p) => p.id !== page.id) }, page, false);

/** "/offers", or "/offers-2" when it is taken. */
export function freePath(site: Site, wanted: string): string {
  const taken = (path: string) => site.pages.some((p) => p.path === path);
  let path = wanted;
  for (let n = 2; taken(path); n++) path = `${wanted}-${n}`;
  return path;
}

/** Moves a page to another address, along with every link that points at it. */
export function movePage(site: Site, id: string, path: string): Site {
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
