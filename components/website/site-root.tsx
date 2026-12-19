"use client";

import {
  createContext,
  useContext,
  useId,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { paletteCss } from "@/lib/website/colors";
import { typeVars } from "@/lib/website/typography";
import type { Locale, Palette, SiteTheme } from "@/lib/website/types";
import "./fonts/fonts.css";
import "./site.css";

interface SiteContextValue {
  locale: Locale;
  palette: Palette;
  /** Menus and dialogs open in here, so they keep the site's colours and fonts. */
  portal: HTMLElement | null;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("Website components must be rendered inside <SiteRoot>");
  return ctx;
}

/** Applies a theme (palette, fonts, motion) and a language to everything inside. */
export function SiteRoot({
  theme,
  locale,
  children,
  className = "",
}: {
  theme: SiteTheme;
  locale: Locale;
  children: ReactNode;
  className?: string;
}) {
  const scope = useId();
  const [portal, setPortal] = useState<HTMLElement | null>(null);

  return (
    <SiteContext.Provider value={{ locale, palette: theme.palette, portal }}>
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
