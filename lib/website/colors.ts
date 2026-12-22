import { contrast, hslToRgb, parseHex, rgbToHsl, toHex, type Rgb } from "@/lib/brand-colors";
import type { Background, Gradient, Palette, SchemeColors, Tone } from "./types";

/**
 * The colour system. A palette is six picked colours and three gradients; the
 * rest (text on buttons, muted text, borders, how a dark band re-colours what
 * sits on it) is worked out here so it stays readable whatever was picked.
 */

const BLACK = "#000000";
const WHITE = "#FFFFFF";
/** WCAG AA for body text, and for shapes such as a button against its band. */
export const AA_TEXT = 4.5;
export const AA_SHAPE = 3;

export const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
const rgb = (hex: string): Rgb => parseHex(hex) ?? { r: 0, g: 0, b: 0 };

export function mix(a: string, b: string, amount: number): string {
  const x = rgb(a);
  const y = rgb(b);
  const f = (m: number, n: number) => m + (n - m) * amount;
  return toHex({ r: f(x.r, y.r), g: f(x.g, y.g), b: f(x.b, y.b) });
}

/** The lowest contrast of a colour against a background (or every gradient stop). */
export function worstContrast(color: string, backgrounds: string[]): number {
  return Math.min(...backgrounds.map((bg) => contrast(rgb(color), rgb(bg))));
}

/** `preferred` if it reads well here, otherwise whichever of white/near-black does. */
export function readableOn(backgrounds: string[], preferred?: string): string {
  if (preferred && worstContrast(preferred, backgrounds) >= AA_TEXT) return preferred;
  const dark = mix(preferred ?? BLACK, BLACK, 0.85);
  return worstContrast(WHITE, backgrounds) >= worstContrast(dark, backgrounds) ? WHITE : dark;
}

/** Nudges a colour towards black or white, only as far as needed to be readable. */
export function ensureContrast(color: string, backgrounds: string[], target = AA_TEXT): string {
  const pole =
    worstContrast(BLACK, backgrounds) > worstContrast(WHITE, backgrounds) ? BLACK : WHITE;
  for (let step = 0; step <= 1; step += 0.04) {
    const candidate = mix(color, pole, step);
    if (worstContrast(candidate, backgrounds) >= target) return candidate;
  }
  return pole;
}

// ─── Gradients ─────────────────────────────────────────────────────────────────

export function gradientCss({ type, angle, stops }: Gradient): string {
  return type === "radial"
    ? `radial-gradient(circle at 30% 20%, ${stops.join(", ")})`
    : `linear-gradient(${angle}deg, ${stops.join(", ")})`;
}

/**
 * The colour a primary fades into. Mixing two distant hues goes grey halfway
 * (blue + yellow), so those fade into a neighbouring hue instead.
 */
function gradientPartner(primary: string, accent: string): string {
  const p = rgbToHsl(rgb(primary));
  const a = rgbToHsl(rgb(accent));
  const gap = Math.abs(p.h - a.h);
  if (p.s < 0.2 || Math.min(gap, 360 - gap) < 75) return mix(primary, accent, 0.38);
  return toHex(hslToRgb({ h: (p.h + 34) % 360, s: p.s * 0.9, l: Math.min(0.62, p.l + 0.1) }));
}

/** Three gradients that belong to a set of colours. */
export function suggestGradients(
  p: Pick<Palette, "primary" | "secondary" | "accent" | "background">
): Palette["gradients"] {
  const onPrimary = readableOn([p.primary]);
  return {
    brand: {
      type: "linear",
      angle: 120,
      stops: [p.primary, ensureContrast(gradientPartner(p.primary, p.accent), [onPrimary])],
    },
    deep: {
      type: "linear",
      angle: 160,
      stops: [mix(p.primary, BLACK, 0.12), mix(p.primary, BLACK, 0.55)],
    },
    soft: {
      type: "linear",
      angle: 135,
      stops: [
        p.background,
        mix(p.background, p.secondary, 0.55),
        mix(p.background, p.accent, 0.22),
      ],
    },
  };
}

/** A clinic's own palette from its main colours. */
export function createPalette(
  seed: Pick<Palette, "id" | "name" | "primary" | "accent"> &
    Partial<Omit<Palette, "id" | "name" | "primary" | "accent">>
): Palette {
  const background = seed.background ?? mix(WHITE, seed.primary, 0.035);
  const secondary = seed.secondary ?? mix(WHITE, seed.primary, 0.18);
  const colours = { primary: seed.primary, accent: seed.accent, background, secondary };
  return {
    description: "لوحة خاصة بالعيادة",
    surface: WHITE,
    foreground: ensureContrast(mix(seed.primary, "#16181D", 0.8), [background], 10),
    gradients: suggestGradients(colours),
    dark: autoDark(seed),
    ...seed,
    ...colours,
  };
}

// ─── Dark mode ─────────────────────────────────────────────────────────────────

/**
 * A palette's dark colours from a few picked ones. The brand colour and the
 * accent are lightened just enough to stand out on the dark page.
 */
export function createDark(
  seed: Pick<SchemeColors, "primary" | "accent" | "background"> &
    Partial<Pick<SchemeColors, "secondary" | "surface" | "foreground">>
): SchemeColors {
  const { background } = seed;
  const surface = seed.surface ?? mix(background, WHITE, 0.06);
  // Far enough from the page that dark text also reads on it, as on a button.
  const primary = ensureContrast(seed.primary, [background, surface], 6);
  const accent = ensureContrast(seed.accent, [background], 6);
  const secondary = seed.secondary ?? mix(background, primary, 0.2);
  const foreground =
    seed.foreground ?? ensureContrast(mix(WHITE, primary, 0.08), [background, surface], 12);
  const colours = { primary, accent, secondary, background, foreground };
  return { ...colours, surface, gradients: darkGradients(colours) };
}

/**
 * Gradients for dark colours. The brand one stays light enough for dark text,
 * and the deep one goes darker than the page instead of towards the brand colour.
 */
export function darkGradients(
  p: Pick<SchemeColors, "primary" | "secondary" | "accent" | "background" | "foreground">
): SchemeColors["gradients"] {
  const light = suggestGradients(p);
  const onBrand = readableOn([p.primary], p.foreground);
  return {
    ...light,
    brand: {
      ...light.brand,
      stops: [p.primary, ensureContrast(light.brand.stops[1], [onBrand])],
    },
    deep: {
      ...light.deep,
      stops: [mix(p.background, p.primary, 0.3), mix(p.background, BLACK, 0.45)],
    },
  };
}

/** Dark colours worked out from light ones: the same hues on a deep page. */
export function autoDark(p: Pick<Palette, "primary" | "accent">): SchemeColors {
  const { h, s } = rgbToHsl(rgb(p.primary));
  const tone = (most: number, l: number) => toHex(hslToRgb({ h, s: Math.min(s, most), l }));
  return createDark({
    primary: p.primary,
    accent: p.accent,
    background: tone(0.35, 0.075),
    surface: tone(0.3, 0.12),
    secondary: tone(0.35, 0.2),
  });
}

// ─── From a background to everything on it ─────────────────────────────────────

const triplet = (hex: string) => {
  const { r, g, b } = rgb(hex);
  return `${Math.round(r)} ${Math.round(g)} ${Math.round(b)}`;
};
const hsl = (hex: string) => {
  const { h, s, l } = rgbToHsl(rgb(hex));
  return `${h.toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`;
};

/**
 * Design tokens for anything placed on `backgrounds` (one colour, or a
 * gradient's stops). They use the variable names the app's Tailwind config
 * already reads, so `bg-background`, `text-heading`, `border-border`… work
 * unchanged and re-colour themselves inside each band.
 */
function bandTokens(
  palette: Pick<Palette, "primary" | "accent" | "foreground" | "surface">,
  backgrounds: string[],
  text: string | null,
  surfaceOverride?: string
): Record<string, string> {
  const base = backgrounds[0];
  const ink = text ?? readableOn(backgrounds, palette.foreground);
  const onDark = worstContrast(WHITE, backgrounds) > worstContrast(BLACK, backgrounds);
  const surface = surfaceOverride ?? (onDark ? mix(base, WHITE, 0.08) : palette.surface);
  const all = [...backgrounds, surface];

  // The main button: the brand colour where it stands out, then the accent,
  // then plain ink (e.g. on a band that already is the brand colour).
  const action =
    [palette.primary, palette.accent].find((c) => worstContrast(c, backgrounds) >= AA_SHAPE) ?? ink;
  const heading = onDark ? ink : ensureContrast(mix(palette.primary, ink, 0.45), all, 7);
  const link = ensureContrast(onDark ? palette.accent : palette.primary, all);
  const muted = mix(base, ink, 0.06);
  const mutedInk = ensureContrast(mix(ink, base, 0.32), [...all, muted]);
  const border = mix(base, ink, 0.14);

  return {
    "--canvas": triplet(base),
    "--ink": triplet(ink),
    "--heading": triplet(heading),
    "--surface": triplet(surface),
    "--brand-primary": triplet(action),
    "--brand-accent": triplet(palette.accent),
    "--brand-ink": triplet(link),
    "--primary-foreground": hsl(readableOn([action])),
    "--accent-foreground": hsl(readableOn([palette.accent], palette.foreground)),
    "--foreground": hsl(ink),
    "--card": hsl(surface),
    "--card-foreground": hsl(ink),
    "--popover": hsl(surface),
    "--popover-foreground": hsl(ink),
    "--secondary": hsl(muted),
    "--secondary-foreground": hsl(ink),
    "--muted": hsl(muted),
    "--muted-foreground": hsl(mutedInk),
    "--border": hsl(border),
    "--input": hsl(border),
    "--ring": hsl(link),
  };
}

export const TONES: { value: Tone; label: string }[] = [
  { value: "page", label: "خلفية الصفحة" },
  { value: "surface", label: "سطح أبيض" },
  { value: "muted", label: "هادئ" },
  { value: "primary", label: "اللون الأساسي" },
  { value: "accent", label: "لون التمييز" },
  { value: "gradient-brand", label: "تدرج العلامة" },
  { value: "gradient-deep", label: "تدرج عميق" },
  { value: "gradient-soft", label: "تدرج ناعم" },
];

/** A page dark enough that bright brand bands would glare on it. */
const isDarkPage = (p: Pick<Palette, "background">) =>
  worstContrast(WHITE, [p.background]) > worstContrast(BLACK, [p.background]);

/** The colour(s) behind a tone. */
export function toneColors(p: Palette, tone: Tone): string[] {
  // In dark mode a brand band is a deep shade of the colour; buttons keep the bright one.
  if (isDarkPage(p) && (tone === "primary" || tone === "accent"))
    return [mix(p.background, tone === "primary" ? p.primary : p.accent, 0.32)];
  if (isDarkPage(p) && tone === "gradient-brand")
    return p.gradients.brand.stops.map((stop) => mix(p.background, stop, 0.4));
  switch (tone) {
    case "page":
      return [p.background];
    case "surface":
      return [p.surface];
    case "muted":
      return [mix(p.background, p.primary, 0.07)];
    case "primary":
      return [p.primary];
    case "accent":
      return [p.accent];
    case "gradient-brand":
      return p.gradients.brand.stops;
    case "gradient-deep":
      return p.gradients.deep.stops;
    case "gradient-soft":
      return p.gradients.soft.stops;
  }
}

const declarations = (vars: Record<string, string>) =>
  Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(";");

/** Stylesheet for a site: root tokens plus one rule per tone. */
export function paletteCss(scope: string, p: Palette): string {
  const root = {
    // The page's own surface colour, even on a dark page.
    ...bandTokens(p, [p.background], p.foreground, p.surface),
    "--gradient-brand": gradientCss(p.gradients.brand),
    "--gradient-brand-ink": hsl(readableOn(p.gradients.brand.stops)),
    "--gradient-text": textGradient(p, [p.background]),
  };
  const rules = TONES.map(({ value }) => {
    const colors = toneColors(p, value);
    const image = value.startsWith("gradient-")
      ? gradientCss({
          ...p.gradients[value.slice("gradient-".length) as keyof Palette["gradients"]],
          stops: colors,
        })
      : "none";
    const vars = {
      ...bandTokens(p, colors, null, value === "page" ? p.surface : undefined),
      "--gradient-text": textGradient(p, colors),
    };
    return `${scope} [data-tone="${value}"]{${declarations(vars)};background-color:${colors[0]};background-image:${image};color:rgb(var(--ink))}`;
  });
  return [`${scope}{${declarations(root)}}`, ...rules].join("\n");
}

const hide = (when: string, part: string) => `${when} .${part}{display:none!important}`;

/** Draws a site in dark mode wherever it is drawn. */
export function darkCss(scope: string, dark: Palette): string {
  return `${paletteCss(scope, dark)}\n${scope}{color-scheme:dark}`;
}

/**
 * Dark mode on a published site: as the visitor's device says, unless they
 * chose with the switch (data-scheme on the site, remembered by the browser).
 * Parts drawn for one mode only (site-light-only / site-dark-only) hide in the other.
 */
export function autoDarkCss(scope: string, dark: Palette): string {
  const chosen = `${scope}[data-scheme="dark"]`;
  const byDevice = `${scope}:not([data-scheme="light"])`;
  return [
    darkCss(chosen, dark),
    hide(chosen, "site-light-only"),
    hide(`${scope}[data-scheme="light"]`, "site-dark-only"),
    `@media (prefers-color-scheme: dark){${darkCss(byDevice, dark)}\n${hide(byDevice, "site-light-only")}}`,
    `@media not all and (prefers-color-scheme: dark){${hide(`${scope}:not([data-scheme="dark"])`, "site-dark-only")}}`,
  ].join("\n");
}

/** The brand gradient adjusted so large text painted with it stays readable. */
function textGradient(p: Pick<Palette, "primary" | "accent">, backgrounds: string[]): string {
  const from = ensureContrast(p.primary, backgrounds);
  const to = ensureContrast(mix(p.accent, p.primary, 0.25), backgrounds);
  return `linear-gradient(100deg, ${from}, ${to})`;
}

/** Attributes that paint a background and re-colour what is inside it. */
export function backgroundProps(
  background: Background,
  palette: Palette
): { "data-tone"?: Tone; style?: Record<string, string> } {
  if (background.type === "tone") return { "data-tone": background.tone };
  const colors = background.type === "color" ? [background.color] : background.gradient.stops;
  return {
    style: {
      ...bandTokens(palette, colors, background.text),
      "--gradient-text": textGradient(palette, colors),
      backgroundColor: colors[0],
      backgroundImage: background.type === "gradient" ? gradientCss(background.gradient) : "none",
      color: "rgb(var(--ink))",
    },
  };
}

// ─── Checks shown to the person editing ────────────────────────────────────────

export interface ContrastCheck {
  label: string;
  foreground: string;
  background: string[];
  ratio: number;
  ok: boolean;
}

/** The pairs people actually read, for the palette editor. */
export function paletteChecks(p: Palette): ContrastCheck[] {
  const check = (label: string, foreground: string, background: string[], min = AA_TEXT) => {
    const ratio = worstContrast(foreground, background);
    return { label, foreground, background, ratio, ok: ratio >= min };
  };
  return [
    check("النص على خلفية الصفحة", p.foreground, [p.background]),
    check("النص على السطح", p.foreground, [p.surface]),
    check("نص الزر الأساسي", readableOn([p.primary]), [p.primary]),
    check("الزر الأساسي على الصفحة", p.primary, [p.background], AA_SHAPE),
    check("نص على لون التمييز", readableOn([p.accent], p.foreground), [p.accent]),
    check(
      "نص على تدرج العلامة",
      readableOn(p.gradients.brand.stops, p.foreground),
      p.gradients.brand.stops
    ),
    check(
      "نص على التدرج العميق",
      readableOn(p.gradients.deep.stops, p.foreground),
      p.gradients.deep.stops
    ),
    check(
      "نص على التدرج الناعم",
      readableOn(p.gradients.soft.stops, p.foreground),
      p.gradients.soft.stops
    ),
  ];
}

/** Warning for an exact background someone typed in, or null when it is fine. */
export function backgroundWarning(background: Background): string | null {
  if (background.type === "tone") return null;
  const colors = background.type === "color" ? [background.color] : background.gradient.stops;
  const ink = background.text ?? readableOn(colors);
  return worstContrast(ink, colors) >= AA_TEXT
    ? null
    : "النص صعب القراءة على هذه الخلفية. جرّب لون نص أغمق أو أفتح.";
}

/** Replaces the main colour inside one section, kept readable on its background. */
export function accentVars(
  color: string | null,
  background: Background,
  palette: Palette
): Record<string, string> | undefined {
  if (!color) return undefined;
  const behind =
    background.type === "tone"
      ? toneColors(palette, background.tone)
      : background.type === "color"
        ? [background.color]
        : background.gradient.stops;
  return { ...actionVars(color), "--brand-ink": triplet(ensureContrast(color, behind)) };
}

/** Re-colours one button with an exact colour (null = leave it to the palette). */
export function actionVars(color: string | null): Record<string, string> | undefined {
  if (!color) return undefined;
  return { "--brand-primary": triplet(color), "--primary-foreground": hsl(readableOn([color])) };
}
