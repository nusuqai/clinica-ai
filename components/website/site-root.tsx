"use client";

import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { AccountView } from "@/lib/website/account";
import { autoDarkCss, darkCss, paletteCss } from "@/lib/website/colors";
import { ANCHOR_PAGE } from "@/lib/website/links";
import { darkPalette } from "@/lib/website/palettes";
import { typeVars } from "@/lib/website/typography";
import type {
  CurrentRecord,
  DarkMode,
  SiteBrand,
  Locale,
  MotionLevel,
  Palette,
  Scheme,
  SiteData,
  SiteSection,
  SiteTheme,
} from "@/lib/website/types";
import "./fonts/fonts.css";
import "./site.css";

/** What a published page knows beyond its design. */
export interface LiveInfo {
  /** Addresses this website has a page for. */
  pages: string[];
  /** Sections a link can reach without leaving the open page. */
  anchors: string[];
  /** Description of each picture, by its address. */
  alts: Record<string, string>;
  /** Who is signed in. The clinic's team may look around, but not book. */
  user: { name: string; patient: boolean } | null;
  /** On the account page: the patient's visits and packages. */
  account?: AccountView;
  /** On the code screen: seconds until another code can be sent. */
  resendIn?: number;
}

interface SiteContextValue {
  locale: Locale;
  /** The colours of the mode this part is drawn in. */
  palette: Palette;
  /**
   * The mode drawn: fixed in the studio; "auto" on a published site with dark
   * mode, where the visitor's device and switch decide and CSS follows.
   */
  scheme: Scheme | "auto";
  /** Both modes' colours, for parts drawn once per mode. */
  palettes: Record<Scheme, Palette>;
  /** The site's dark mode settings. */
  darkMode: DarkMode;
  /** The site's logo and pictures of the clinic. */
  brand: SiteBrand;
  motion: MotionLevel;
  /** Address of the open page, for marking it in menus. */
  path: string;
  /** null in the studio, where links are followed by the editor instead. */
  live: LiveInfo | null;
  /** Menus and dialogs open in here, so they keep the site's colours and fonts. */
  portal: HTMLElement | null;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("Website components must be rendered inside <SiteRoot>");
  return ctx;
}

/**
 * Where a link really goes. "#doctors" scrolls when the open page has doctors;
 * anywhere else it opens the page that shows them.
 */
function followable(href: string, path: string, { pages, anchors }: LiveInfo): string {
  if (!href.startsWith("#")) return href;
  const anchor = href.slice(1);
  if (!anchor) return path === "/" ? "#" : "/";
  if (anchors.includes(anchor)) return href;
  const page = ANCHOR_PAGE[href];
  return page && page !== path && pages.includes(page) ? page : `/${href}`;
}

/** Every link of a website. */
export const A = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(function A(
  { href, children, ...rest },
  ref
) {
  const { live, path } = useSite();
  return (
    <a ref={ref} href={href && live ? followable(href, path, live) : href} {...rest}>
      {children}
    </a>
  );
});

const RecordContext = createContext<CurrentRecord | null>(null);
/** The service or doctor a details page is about. */
export const CurrentRecordProvider = RecordContext.Provider;
export const useCurrentRecord = () => useContext(RecordContext);

const DataContext = createContext<SiteData | null>(null);

/** Lets small parts (a WhatsApp button deep in a card) reach the clinic's data. */
export const SiteDataProvider = DataContext.Provider;
export const useSiteData = () => useContext(DataContext);

export type NestedSection = ComponentType<{ section: SiteSection; data: SiteData }>;
const NestedContext = createContext<NestedSection | null>(null);

/**
 * How a custom section draws a ready component inside it. The studio and the
 * public site load components differently, so each brings its own.
 */
export const NestedSectionProvider = NestedContext.Provider;
export const useNestedSection = () => useContext(NestedContext);

/** Where a visitor's light / dark choice is remembered, for every clinic site. */
export const SCHEME_KEY = "site-scheme";
/** Runs as the page arrives, before it is painted, so a chosen mode never flashes. */
const RECALL_SCHEME = `try{var s=localStorage.getItem("${SCHEME_KEY}");if(s==="dark"||s==="light")document.currentScript.parentElement.setAttribute("data-scheme",s)}catch(e){}`;

/** Applies a theme (palette, fonts, motion) and a language to everything inside. */
export function SiteRoot({
  theme,
  locale,
  scheme = "light",
  path = "/",
  live = null,
  children,
  className = "",
}: {
  theme: SiteTheme;
  locale: Locale;
  /** The mode to draw in the studio. A published site follows its visitor. */
  scheme?: Scheme;
  path?: string;
  live?: LiveInfo | null;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  // A live page holds one site. The studio may draw several side by side.
  const scope = live ? "live" : id;
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const mode = live ? (theme.darkMode.enabled ? "auto" : "light") : scheme;
  const palettes = { light: theme.palette, dark: darkPalette(theme.palette) };
  const at = `[data-site="${scope}"]`;
  const css =
    mode === "dark"
      ? darkCss(at, palettes.dark)
      : paletteCss(at, palettes.light) +
        (mode === "auto" ? `\n${autoDarkCss(at, palettes.dark)}` : "");

  // Opening another page without a reload draws a new root: the script above
  // does not run again, so the visitor's choice is put back here.
  useLayoutEffect(() => {
    if (mode !== "auto" || !root.current) return;
    try {
      const chosen = localStorage.getItem(SCHEME_KEY);
      if (chosen === "dark" || chosen === "light") root.current.dataset.scheme = chosen;
    } catch {}
  }, [mode]);

  return (
    <SiteContext.Provider
      value={{
        locale,
        palette: palettes[mode === "dark" ? "dark" : "light"],
        scheme: mode,
        palettes,
        darkMode: theme.darkMode,
        brand: theme.brand,
        motion: theme.motion,
        path,
        live,
        portal,
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div
        ref={root}
        data-site={scope}
        data-motion={theme.motion}
        // On a published site the visitor's choice is set before React arrives.
        data-scheme={mode === "auto" ? undefined : mode}
        suppressHydrationWarning
        dir={locale === "ar" ? "rtl" : "ltr"}
        lang={locale}
        className={`site-root ${className}`}
        style={typeVars(theme.type) as CSSProperties}
      >
        {mode === "auto" && <script dangerouslySetInnerHTML={{ __html: RECALL_SCHEME }} />}
        {children}
        <div ref={setPortal} />
      </div>
    </SiteContext.Provider>
  );
}

/**
 * A part drawn once per mode on a published site with dark mode: CSS shows the
 * copy for the mode the visitor sees. Inside, colours are that mode's.
 */
export function SchemeCopy({ scheme, children }: { scheme: Scheme; children: ReactNode }) {
  const site = useSite();
  return (
    <SiteContext.Provider value={{ ...site, scheme, palette: site.palettes[scheme] }}>
      <div className={`contents site-${scheme}-only`}>{children}</div>
    </SiteContext.Provider>
  );
}
