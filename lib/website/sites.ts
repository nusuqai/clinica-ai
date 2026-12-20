import type { LinkItem } from "./fields";
import { SAMPLE_PAGES, type SamplePage } from "./sample-pages";
import type { L10n, Site, SitePage, SiteSection } from "./types";

/**
 * Pages every website has. They can be redesigned freely, but not deleted or
 * moved to another address, because links we send to patients point at them.
 */
export const REQUIRED_PAGES: { path: string; title: L10n }[] = [
  { path: "/", title: { ar: "الرئيسية", en: "Home" } },
  { path: "/services", title: { ar: "الخدمات", en: "Services" } },
  { path: "/doctors", title: { ar: "الأطباء", en: "Doctors" } },
  { path: "/contact", title: { ar: "الفروع والتواصل", en: "Branches and contact" } },
];

/** What a required page holds before anyone designs it. */
const STARTING_SECTIONS: Record<string, SiteSection[]> = {
  "/services": [
    {
      component: "services-showcase",
      config: { background: { type: "tone", tone: "page" }, initial: 9 },
    },
    {
      component: "help-faq",
      config: { source: "topics", background: { type: "tone", tone: "surface" } },
    },
    { component: "help-cta" },
  ],
  "/doctors": [{ component: "doctors-directory" }, { component: "reviews-slider" }],
  "/contact": [
    { component: "contact-branches" },
    {
      component: "help-faq",
      config: { source: "general", background: { type: "tone", tone: "surface" } },
    },
  ],
};

const linkTo = (page: Pick<SitePage, "path" | "title">): LinkItem => ({
  label: page.title,
  href: page.path,
});

const requiredPage = (path: string, title: L10n, sections: SiteSection[]): SitePage => ({
  id: path === "/" ? "home" : path.slice(1),
  path,
  title,
  required: true,
  sections,
});

function toSite(sample: SamplePage): Site {
  const [header, ...rest] = sample.sections;
  const footer = rest.pop()!;
  const pages = [
    ...REQUIRED_PAGES.map((p) =>
      requiredPage(p.path, p.title, p.path === "/" ? rest : STARTING_SECTIONS[p.path])
    ),
    ...(sample.extraPages ?? []),
  ];
  return {
    id: sample.id,
    name: sample.name,
    description: sample.description,
    paletteId: sample.paletteId,
    fontPairId: sample.fontPairId,
    header: { ...header, config: { ...header.config, links: pages.map(linkTo) } },
    footer: { ...footer, config: { ...footer.config, links: pages.map(linkTo) } },
    pages,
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
    pages: follow(site.pages).map((p) => (p.id === id ? { ...p, path } : p)),
  };
}
