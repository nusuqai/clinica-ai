/**
 * Clinic brand colours: pick a theme (primary + accent) from a logo's pixels,
 * and turn stored colours into the CSS variables the clinic site reads.
 *
 * Pure functions only — the browser side (reading a logo into pixels) lives in
 * `brand-colors-client.ts`.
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

// ─── Extraction ────────────────────────────────────────────────────────────────

interface Bucket {
  rgb: Rgb;
  hsl: Hsl;
  weight: number;
}

/**
 * Pick a brand theme from RGBA pixels (e.g. a logo drawn on a small canvas).
 * Returns null for a logo with no real colour (black / white / grey only) —
 * the platform defaults then stay.
 */
export function brandColorsFromPixels(data: ArrayLike<number>): BrandColors | null {
  // Quantize to 4 bits per channel and count, ignoring transparent pixels and
  // the near-white / near-black backgrounds most logos sit on.
  const buckets = new Map<number, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i + 3 < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 128) continue;
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    const max = Math.max(r, g, b),
      min = Math.min(r, g, b);
    if (min > 235) continue; // white background
    if (max < 20) continue; // pure black outline / background
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const e = buckets.get(key);
    if (e) {
      e.r += r;
      e.g += g;
      e.b += b;
      e.n++;
    } else buckets.set(key, { r, g, b, n: 1 });
  }
  const list: Bucket[] = [...buckets.values()].map((e) => {
    const rgb = { r: e.r / e.n, g: e.g / e.n, b: e.b / e.n };
    return { rgb, hsl: rgbToHsl(rgb), weight: e.n };
  });
  const total = list.reduce((sum, x) => sum + x.weight, 0);
  if (total === 0) return null;

  // Chromatic colours, merged by hue (24° bins) so shades of one ink count together.
  const chromatic = list.filter((x) => x.hsl.s >= 0.25 && x.hsl.l >= 0.12 && x.hsl.l <= 0.85);
  if (chromatic.reduce((sum, x) => sum + x.weight, 0) < total * 0.03) return null;

  const hueBins = new Map<number, Bucket[]>();
  for (const x of chromatic) {
    const bin = Math.round(x.hsl.h / 24) % 15;
    hueBins.set(bin, [...(hueBins.get(bin) ?? []), x]);
  }
  const groups = [...hueBins.values()]
    .map((members) => {
      const weight = members.reduce((sum, x) => sum + x.weight, 0);
      // Representative: the most saturated well-populated shade of the group.
      const rep = members.reduce((best, x) =>
        x.weight * (0.5 + x.hsl.s) > best.weight * (0.5 + best.hsl.s) ? x : best
      );
      const darkest = members.reduce((best, x) => (x.hsl.l < best.hsl.l ? x : best));
      return { weight, rep, darkest };
    })
    .sort((a, b) => b.weight * (0.6 + b.rep.hsl.s) - a.weight * (0.6 + a.rep.hsl.s));

  const main = groups[0];
  // A second, clearly different colour makes a better accent when the logo has
  // one: vivid, a real part of the logo (not a thin detail), and apart from the
  // main colour in hue or in lightness (navy + cyan are close hues).
  const second = groups.find(
    (g) =>
      g !== main &&
      g.weight >= total * 0.06 &&
      g.rep.hsl.s >= 0.4 &&
      (hueDistance(g.rep.hsl.h, main.rep.hsl.h) >= 25 ||
        Math.abs(g.rep.hsl.l - main.rep.hsl.l) >= 0.25)
  );

  // Primary: the main hue made deep (keeps the brand's hue, works behind white text).
  const mainHsl = main.darkest.hsl.l < 0.32 ? main.darkest.hsl : main.rep.hsl;
  const primary = darkenForWhite(
    hslToRgb({
      h: mainHsl.h,
      s: Math.min(0.75, Math.max(0.45, mainHsl.s)),
      l: Math.min(mainHsl.l, 0.2),
    })
  );

  // Accent: the vivid colour (second hue if any, else the main one), kept
  // readable on the primary.
  const accentHsl = (second ?? main).rep.hsl;
  const accentBase = hslToRgb({
    h: accentHsl.h,
    s: Math.max(0.55, accentHsl.s),
    l: Math.min(0.62, Math.max(0.42, accentHsl.l)),
  });
  const accent = lightenOn(accentBase, primary, 4.5);

  return { primary: toHex(primary), accent: toHex(accent) };
}

function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

// ─── Applying a theme ──────────────────────────────────────────────────────────

/**
 * CSS variable values ("r g b") for a clinic's stored colours, or null when it
 * has none. Colours are made safe for their role first: the primary dark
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
