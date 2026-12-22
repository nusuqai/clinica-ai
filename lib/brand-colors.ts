/**
 * Colour math, and the CSS variables a clinic's own pages (sign-in, patient
 * pages, the standard landing page) read: made from its website's palette.
 *
 * Roles, matching the platform theme (navy #0B1F3A + cyan #00C2CB):
 * - primary: deep brand colour behind white text (hero, nav, footer, buttons).
 * - accent:  vivid colour for highlights, icons and call-to-action buttons.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface BrandColors {
  primary: string; // #rrggbb
  accent: string; // #rrggbb
}

/** Platform defaults (also the CSS variable defaults in globals.css). */
export const DEFAULT_BRAND: BrandColors = { primary: "#0B1F3A", accent: "#00C2CB" };

// ─── Conversions ───────────────────────────────────────────────────────────────

export function parseHex(hex: string | null | undefined): Rgb | null {
  if (!hex) return null;
  const m = hex.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function toHex({ r, g, b }: Rgb): string {
  const c = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

interface Hsl {
  h: number; // 0–360
  s: number; // 0–1
  l: number; // 0–1
}

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255,
    gn = g / 255,
    bn = b / 255;
  const max = Math.max(rn, gn, bn),
    min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

export function hslToRgb({ h, s, l }: Hsl): Rgb {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 };
}

// ─── Contrast (WCAG 2) ─────────────────────────────────────────────────────────

function luminance({ r, g, b }: Rgb): number {
  const ch = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

export function contrast(a: Rgb, b: Rgb): number {
  const la = luminance(a),
    lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const WHITE: Rgb = { r: 255, g: 255, b: 255 };

/** Darken until white text on it reaches `min` contrast (body text: 4.5). */
function darkenForWhite(c: Rgb, min = 7): Rgb {
  const hsl = rgbToHsl(c);
  let out = c;
  while (contrast(out, WHITE) < min && hsl.l > 0.04) {
    hsl.l -= 0.02;
    out = hslToRgb(hsl);
  }
  return out;
}

/** Lighten until it reaches `min` contrast against a dark background. */
function lightenOn(c: Rgb, bg: Rgb, min = 4.5): Rgb {
  const hsl = rgbToHsl(c);
  let out = c;
  while (contrast(out, bg) < min && hsl.l < 0.9) {
    hsl.l += 0.02;
    out = hslToRgb(hsl);
  }
  return out;
}

// ─── Applying a theme ──────────────────────────────────────────────────────────

/**
 * CSS variable values ("r g b") for a clinic's colours, or null when it has
 * none. Colours are made safe for their role first: the primary dark
 * enough for white text, the accent readable on the primary — so a hand-typed
 * light primary can't make the site unreadable.
 */
export function brandCssVars(
  primary: string | null | undefined,
  accent: string | null | undefined
): { primary: string; accent: string } | null {
  const p = parseHex(primary);
  const a = parseHex(accent);
  if (!p && !a) return null;
  const safePrimary = darkenForWhite(p ?? parseHex(DEFAULT_BRAND.primary)!, 4.5);
  const safeAccent = lightenOn(a ?? parseHex(DEFAULT_BRAND.accent)!, safePrimary, 3);
  const triple = ({ r, g, b }: Rgb) => `${Math.round(r)} ${Math.round(g)} ${Math.round(b)}`;
  return { primary: triple(safePrimary), accent: triple(safeAccent) };
}
