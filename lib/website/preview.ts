import type { CurrentRecord, Locale, Scheme, SiteData, SiteSection, SiteTheme } from "./types";

/**
 * The catalogue draws components inside an iframe, so phone and tablet sizes
 * use the real breakpoints and fixed elements stay inside the frame. These are
 * the messages between the two.
 */
export const PREVIEW_PATH = "/platform/website-preview";

export interface PreviewState {
  /** One section on its own, or a whole page of them. */
  sections: SiteSection[];
  data: SiteData;
  theme: SiteTheme;
  locale: Locale;
  /** Light or dark mode, as the editor's switch says. */
  scheme?: Scheme;
  /** Address of the open page, when a whole site is shown. */
  path?: string;
  /** On a details page: the service or doctor shown. */
  record?: CurrentRecord | null;
}

/** What to bring into view: a section by its place or its anchor. Neither = the top. */
export interface PreviewTarget {
  section?: number;
  anchor?: string;
}

export type PreviewMessage =
  // From the frame.
  | { type: "site-preview:ready" }
  /** A link that leaves the open page, or a section that is not on it. */
  | { type: "site-preview:link"; href: string }
  | { type: "site-preview:select"; section: number }
  | { type: "site-preview:locale" }
  /** The site's own light / dark switch was pressed. */
  | { type: "site-preview:scheme" }
  // To the frame.
  | { type: "site-preview:render"; state: PreviewState }
  | { type: "site-preview:show"; target: PreviewTarget };
