"use client";

import {
  createContext,
  useContext,
  useId,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from "react";
import { paletteCss } from "@/lib/website/colors";
import { typeVars } from "@/lib/website/typography";
import type {
  Locale,
  MotionLevel,
  Palette,
  SiteData,
  SiteSection,
  SiteTheme,
} from "@/lib/website/types";
import "./fonts/fonts.css";
import "./site.css";

interface SiteContextValue {
  locale: Locale;
  palette: Palette;
  motion: MotionLevel;
  /** Address of the open page, for marking it in menus. */
  path: string;
  /** Menus and dialogs open in here, so they keep the site's colours and fonts. */
  portal: HTMLElement | null;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("Website components must be rendered inside <SiteRoot>");
  return ctx;
}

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

/** Applies a theme (palette, fonts, motion) and a language to everything inside. */
export function SiteRoot({
  theme,
  locale,
  path = "/",
  children,
  className = "",
}: {
  theme: SiteTheme;
  locale: Locale;
  path?: string;
  children: ReactNode;
  className?: string;
}) {
  const scope = useId();
  const [portal, setPortal] = useState<HTMLElement | null>(null);

  return (
    <SiteContext.Provider
      value={{ locale, palette: theme.palette, motion: theme.motion, path, portal }}
    >
      <style
        dangerouslySetInnerHTML={{ __html: paletteCss(`[data-site="${scope}"]`, theme.palette) }}
      />
      <div
        data-site={scope}
        data-motion={theme.motion}
        dir={locale === "ar" ? "rtl" : "ltr"}
        lang={locale}
        className={`site-root ${className}`}
        style={typeVars(theme.type) as CSSProperties}
      >
        {children}
        <div ref={setPortal} />
      </div>
    </SiteContext.Provider>
  );
}
