/**
 * How an image sits in its frame, set apart for each screen size: the frame's
 * shape or height, its width, whether the photo fills it or shows whole, the
 * point that stays in view, and a zoom.
 *
 * Nothing set = the section's own design. A smaller screen follows the larger
 * one until it is given its own value: the phone follows the tablet, the tablet
 * follows the computer.
 *
 * The values become CSS, so they are checked here, never trusted: only known
 * shapes and numbers within their limits get through.
 */

export const VIEW_DEVICES = ["desktop", "tablet", "phone"] as const;
export type ViewDevice = (typeof VIEW_DEVICES)[number];

export const VIEW_SHAPES = ["1/1", "4/3", "3/2", "16/9", "21/9", "3/4", "9/16", "height"] as const;
export type ViewShape = (typeof VIEW_SHAPES)[number];

export interface ImageViewSet {
  /** A fixed shape, or a fixed height. */
  shape?: ViewShape;
  /** In px, with the "height" shape. */
  height?: number;
  /** Percent of the space the frame has. */
  width?: number;
  align?: "start" | "center" | "end";
  /** Fill the frame and crop, or show the whole photo. */
  fit?: "cover" | "contain";
  /** The point that stays in view, in percent from the start and the top. */
  x?: number;
  y?: number;
  /** 100 = as it is. */
  zoom?: number;
}

export type ImageView = Partial<Record<ViewDevice, ImageViewSet>>;

export const VIEW_LIMITS = {
  height: { min: 80, max: 1200 },
  width: { min: 20, max: 100 },
  zoom: { min: 100, max: 300 },
} as const;

/** The screen widths where each size starts to apply; the preview uses the same. */
const QUERIES: Record<ViewDevice, string | null> = {
  desktop: null,
  tablet: "(max-width: 1023.98px)",
  phone: "(max-width: 767.98px)",
};

const num = (v: unknown, min: number, max: number): number | undefined =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.round(Math.min(max, Math.max(min, v)))
    : undefined;
const oneOf = <T extends string>(v: unknown, list: readonly T[]): T | undefined =>
  list.includes(v as T) ? (v as T) : undefined;

/** Only what is valid, and only what is set. */
export function cleanSet(raw: unknown): ImageViewSet {
  if (!raw || typeof raw !== "object") return {};
  const r = raw as Record<string, unknown>;
  const set: ImageViewSet = {
    shape: oneOf(r.shape, VIEW_SHAPES),
    height: num(r.height, VIEW_LIMITS.height.min, VIEW_LIMITS.height.max),
    width: num(r.width, VIEW_LIMITS.width.min, VIEW_LIMITS.width.max),
    align: oneOf(r.align, ["start", "center", "end"] as const),
    fit: oneOf(r.fit, ["cover", "contain"] as const),
    x: num(r.x, 0, 100),
    y: num(r.y, 0, 100),
    zoom: num(r.zoom, VIEW_LIMITS.zoom.min, VIEW_LIMITS.zoom.max),
  };
  return Object.fromEntries(Object.entries(set).filter(([, v]) => v !== undefined));
}

export function cleanView(raw: unknown): ImageView {
  if (!raw || typeof raw !== "object") return {};
  const view: ImageView = {};
  for (const d of VIEW_DEVICES) {
    const set = cleanSet((raw as Record<string, unknown>)[d]);
    if (Object.keys(set).length) view[d] = set;
  }
  return view;
}

export const isViewSet = (raw: unknown) => Object.keys(cleanView(raw)).length > 0;

/**
 * What each size really shows: its own values over the larger sizes'. For the
 * editor, to show what a phone inherits.
 */
export function resolvedSet(view: ImageView, device: ViewDevice): ImageViewSet {
  const upTo = VIEW_DEVICES.slice(0, VIEW_DEVICES.indexOf(device) + 1);
  return Object.assign({}, ...upTo.map((d) => view[d] ?? {}));
}

/** How a frame sits in its section, so a setting can never push it out. */
export interface FrameFit {
  /**
   * The frame covers the box it sits in (`absolute inset-0`). Its size is that
   * box's size, so the shape, height and width settings go to the box.
   */
  fill?: boolean;
  /**
   * False when the design decides the size (a full-section background, a tile
   * in a mosaic): only fit, focus and zoom apply.
   */
  sizing?: boolean;
  /** Text laid over the photo needs this much height, in px, to stay whole. */
  floor?: number;
}

/** The declarations of one size: for the frame's size, its look, and the picture. */
function rules(set: ImageViewSet, inherited: ImageViewSet, fit: FrameFit) {
  const size: string[] = [];
  const frame: string[] = [];
  const media: string[] = [];
  // Never shorter than the text on the photo, never wider than its space.
  const least = `min-height:${fit.floor ?? 0}px`;
  if (fit.sizing !== false) {
    if (set.shape === "height") {
      const h = set.height ?? inherited.height ?? 360;
      size.push(`height:${h}px`, "aspect-ratio:auto", least, "max-height:none");
    } else if (set.shape) {
      size.push(`aspect-ratio:${set.shape}`, "height:auto", least, "max-height:none");
    } else if (set.height !== undefined && inherited.shape === "height") {
      size.push(`height:${set.height}px`);
    }
    if (set.shape) size.push("max-width:100%", "min-width:0");
    if (set.width !== undefined) size.push(`width:${set.width}%`, "max-width:100%");
    if (set.align || set.width !== undefined) {
      const align = set.align ?? inherited.align ?? "center";
      const [start, end] =
        align === "start" ? ["0", "auto"] : align === "end" ? ["auto", "0"] : ["auto", "auto"];
      size.push(`margin-inline-start:${start}`, `margin-inline-end:${end}`);
    }
  }
  if (set.fit === "contain") {
    media.push("object-fit:contain");
    frame.push("background-color:hsl(var(--secondary))");
  } else if (set.fit === "cover") media.push("object-fit:cover");
  if (set.x !== undefined || set.y !== undefined) {
    const x = set.x ?? inherited.x ?? 50;
    const y = set.y ?? inherited.y ?? 50;
    media.push(`object-position:${x}% ${y}%`, `transform-origin:${x}% ${y}%`);
  }
  // A zoomed photo stays inside its frame, whatever the design's box does.
  if (set.zoom !== undefined) {
    media.push(`transform:scale(${set.zoom / 100})`);
    frame.push("overflow:hidden");
  }
  return { size, frame, media };
}

/** Scoped CSS for one frame, or "" when nothing is set. */
export function imageViewCss(frameId: string, raw: unknown, fit: FrameFit = {}): string {
  const view = cleanView(raw);
  const id = frameId.replace(/[^a-zA-Z0-9_-]/g, "");
  const frame = `.site-frame[data-frame="${id}"]`;
  const media = `${frame} :is(img,video)`;
  // A frame that covers its box is sized through the box.
  const sized = fit.fill ? `:has(> ${frame})` : frame;
  const important = (list: string[]) => list.map((d) => `${d}!important`).join(";");
  let css = "";
  let inherited: ImageViewSet = {};
  for (const d of VIEW_DEVICES) {
    const set = view[d];
    if (set) {
      const r = rules(set, inherited, fit);
      const own = fit.fill ? r.frame : [...r.size, ...r.frame];
      let block = "";
      if (fit.fill && r.size.length) block += `${sized}{${important(r.size)}}`;
      if (own.length) block += `${frame}{${important(own)}}`;
      if (r.media.length) block += `${media}{${important(r.media)}}`;
      if (block) css += QUERIES[d] ? `@media ${QUERIES[d]}{${block}}` : block;
      inherited = { ...inherited, ...set };
    }
  }
  return css;
}
