import { contrast, ensureContrast, hslTriplet, mix, readableOn, rgbTriplet } from "./color";
import { FONT_PAIRS } from "./font-pairs";
import type { SiteTheme, Tone } from "./schema";

// Turns a site's theme into the CSS variables the whole app's Tailwind tokens
// read (tailwind.config.ts): `--canvas`, `--ink`, `--surface`, `--heading`,
// `--brand-primary`, `--brand-accent` as "r g b" and the shadcn set as
// "h s% l%". Sections never use a raw colour — they use the semantic classes,
// so any section works with any theme.

/** Every colour a site uses, as hex. Derived from the handful the admin sets. */
export interface Palette {
  primary: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
  background: string;
  surface: string;
  /** A band tinted with the primary colour. */
  tint: string;
  ink: string;
  heading: string;
  muted: string;
  mutedInk: string;
  border: string;
  /** A brand colour that is readable as text on the background. */
  brandText: string;
}

export function derivePalette(theme: SiteTheme): Palette {
  const c = theme.colors;
  const dark = theme.mode === "dark";
  const ink = ensureContrast(c.ink, c.background, 7);
  const heading = ensureContrast(
    c.heading ?? (contrast(c.primary, c.background) >= 7 ? c.primary : ink),
    c.background,
    4.5
  );
  const muted = mix(c.background, c.primary, dark ? 0.14 : 0.06);
  // Secondary text has to stay readable on the page, on cards and on the tint.
  let mutedInk = mix(ink, c.background, 0.34);
  for (const bg of [c.background, c.surface, muted]) mutedInk = ensureContrast(mutedInk, bg, 4.5);
  return {
    primary: c.primary,
    onPrimary: readableOn(c.primary, ["#ffffff", c.background, ink, "#000000"]),
    accent: c.accent,
    onAccent: readableOn(c.accent, ["#ffffff", ink, c.background, "#000000"]),
    background: c.background,
    surface: c.surface,
    // On a dark site the primary is a light colour, and mixing it in only greys
    // the page; the accent warms it instead.
    tint: dark ? mix(c.background, c.accent, 0.1) : mix(c.background, c.primary, 0.08),
    ink,
    heading,
    muted,
    mutedInk,
    border: mix(c.background, ink, dark ? 0.18 : 0.13),
    brandText: readableOn(c.background, [c.primary, c.accent, heading]),
  };
}

/** The palette as seen inside a section band of the given tone. */
export function tonePalette(p: Palette, tone: Tone, dark: boolean): Palette {
  if (tone === "canvas") return p;
  if (tone === "surface") {
    // Cards inside a surface band take the page colour, so they still stand out.
    return { ...p, background: p.surface, surface: p.background };
  }
  if (tone === "tint") {
    return {
      ...p,
      background: p.tint,
      mutedInk: ensureContrast(p.mutedInk, p.tint, 4.5),
      brandText: readableOn(p.tint, [p.primary, p.accent, p.heading]),
    };
  }
  // inverse: a block filled with the primary colour. Text takes the on-primary
  // colour, and "primary" buttons flip to it so they stay visible.
  const bg = p.primary;
  const fg = p.onPrimary;
  const accentOk = contrast(p.accent, bg) >= 3;
  return {
    primary: fg,
    onPrimary: bg,
    accent: accentOk ? p.accent : fg,
    onAccent: accentOk ? p.onAccent : bg,
    background: bg,
    surface: mix(bg, fg, dark ? 0.1 : 0.08),
    tint: mix(bg, fg, 0.14),
    ink: mix(fg, bg, 0.12),
    heading: fg,
    muted: mix(bg, fg, 0.1),
    mutedInk: ensureContrast(mix(fg, bg, 0.3), bg, 4.5),
    border: mix(bg, fg, 0.22),
    brandText: accentOk && contrast(p.accent, bg) >= 4.5 ? p.accent : fg,
  };
}

function paletteVars(p: Palette): string[] {
  return [
    `--brand-primary:${rgbTriplet(p.primary)}`,
    `--brand-accent:${rgbTriplet(p.accent)}`,
    `--canvas:${rgbTriplet(p.background)}`,
    `--surface:${rgbTriplet(p.surface)}`,
    `--ink:${rgbTriplet(p.ink)}`,
    `--heading:${rgbTriplet(p.heading)}`,
    `--site-tint:${rgbTriplet(p.tint)}`,
    `--site-brand:${rgbTriplet(p.brandText)}`,
    `--site-muted-ink:${rgbTriplet(p.mutedInk)}`,
    `--site-line:${rgbTriplet(p.border)}`,
    `--site-on-accent:${rgbTriplet(p.onAccent)}`,
    `--foreground:${hslTriplet(p.ink)}`,
    `--primary-foreground:${hslTriplet(p.onPrimary)}`,
    `--accent-foreground:${hslTriplet(p.onAccent)}`,
    `--secondary:${hslTriplet(p.muted)}`,
    `--secondary-foreground:${hslTriplet(p.heading)}`,
    `--card:${hslTriplet(p.surface)}`,
    `--card-foreground:${hslTriplet(p.ink)}`,
    `--popover:${hslTriplet(p.surface)}`,
    `--popover-foreground:${hslTriplet(p.ink)}`,
    `--muted:${hslTriplet(p.muted)}`,
    `--muted-foreground:${hslTriplet(p.mutedInk)}`,
    `--border:${hslTriplet(p.border)}`,
    `--input:${hslTriplet(p.border)}`,
    `--ring:${hslTriplet(p.brandText)}`,
  ];
}

const RADIUS_REM: Record<SiteTheme["radius"], string> = {
  none: "0rem",
  sm: "0.25rem",
  md: "0.625rem",
  lg: "1rem",
  xl: "1.75rem",
};

/** Vertical padding of a section band: [mobile, desktop]. */
const DENSITY_REM: Record<SiteTheme["density"], [string, string]> = {
  compact: ["3rem", "4rem"],
  regular: ["4rem", "6rem"],
  airy: ["5rem", "8.5rem"],
};

function buttonRadius(theme: SiteTheme): string {
  if (theme.buttonShape === "pill") return "999px";
  if (theme.buttonShape === "square") return "0rem";
  return `min(${RADIUS_REM[theme.radius]}, 0.875rem)`;
}

/**
 * The `<style>` text for a site. Variables are set on `<html>` while a site is
 * on the page (any page with the `.site-root` wrapper), so dialogs and the
 * chat panel — which render outside the wrapper — follow the theme too.
 * `fonts` are the CSS font-family values of the chosen pair.
 */
export function siteThemeCss(theme: SiteTheme, fonts: { display: string; body: string }): string {
  const dark = theme.mode === "dark";
  const base = derivePalette(theme);
  const [padMobile, padDesktop] = DENSITY_REM[theme.density];
  const root = [
    `color-scheme:${theme.mode}`,
    ...paletteVars(base),
    `--radius:${RADIUS_REM[theme.radius]}`,
    `--site-btn-radius:${buttonRadius(theme)}`,
    `--site-pad:${padMobile}`,
    `--site-h-weight:${FONT_PAIRS[theme.fontPair].headingWeight}`,
    `--site-hero-weight:${FONT_PAIRS[theme.fontPair].heroWeight}`,
    // The app's two font variables, repointed at the site's pair.
    `--font-cairo:${fonts.display}`,
    `--font-tajawal:${fonts.body}`,
  ];
  const tones = (["surface", "tint", "inverse"] as const).map(
    (tone) =>
      `.site-root [data-tone="${tone}"]{${paletteVars(tonePalette(base, tone, dark)).join(";")}}`
  );
  return [
    `html:has(.site-root){${root.join(";")}}`,
    `@media (min-width:1024px){html:has(.site-root){--site-pad:${padDesktop}}}`,
    ...tones,
  ].join("");
}

export interface ContrastIssue {
  pair: string;
  ratio: number;
  min: number;
}

/** Text/background pairs of a theme that fall short of WCAG AA, for the editor. */
export function themeContrastIssues(theme: SiteTheme): ContrastIssue[] {
  const c = theme.colors;
  const p = derivePalette(theme);
  const checks: [string, string, string, number][] = [
    ["النص على الخلفية", c.ink, c.background, 4.5],
    ["النص على البطاقات", c.ink, c.surface, 4.5],
    ["نص الأزرار على اللون الأساسي", p.onPrimary, c.primary, 4.5],
    ["اللون الأساسي على الخلفية", c.primary, c.background, 3],
    ["اللون المميز على الخلفية", c.accent, c.background, 3],
  ];
  return checks
    .map(([pair, fg, bg, min]) => ({ pair, ratio: contrast(fg, bg), min }))
    .filter((r) => r.ratio < r.min);
}
