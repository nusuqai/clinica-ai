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

/** The declarations of one size, for the frame and for the picture inside it. */
function rules(set: ImageViewSet, inherited: ImageViewSet) {
  const frame: string[] = [];
  const media: string[] = [];
  if (set.shape === "height") {
    const h = set.height ?? inherited.height ?? 360;
    frame.push(`height:${h}px`, "aspect-ratio:auto", "min-height:0", "max-height:none");
  } else if (set.shape) {
    frame.push(`aspect-ratio:${set.shape}`, "height:auto", "min-height:0", "max-height:none");
  } else if (set.height !== undefined && inherited.shape === "height") {
    frame.push(`height:${set.height}px`);
  }
  if (set.width !== undefined) frame.push(`width:${set.width}%`, "max-width:100%");
  if (set.align || set.width !== undefined) {
    const align = set.align ?? inherited.align ?? "center";
    const [start, end] =
      align === "start" ? ["0", "auto"] : align === "end" ? ["auto", "0"] : ["auto", "auto"];
    frame.push(`margin-inline-start:${start}`, `margin-inline-end:${end}`);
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
  if (set.zoom !== undefined) media.push(`transform:scale(${set.zoom / 100})`);
  return { frame, media };
}

/** Scoped CSS for one frame, or "" when nothing is set. */
export function imageViewCss(frameId: string, raw: unknown): string {
  const view = cleanView(raw);
  const id = frameId.replace(/[^a-zA-Z0-9_-]/g, "");
  const frame = `.site-frame[data-frame="${id}"]`;
  const media = `${frame} :is(img,video)`;
  const important = (list: string[]) => list.map((d) => `${d}!important`).join(";");
  let css = "";
  let inherited: ImageViewSet = {};
  for (const d of VIEW_DEVICES) {
    const set = view[d];
    if (set) {
      const r = rules(set, inherited);
      let block = "";
      if (r.frame.length) block += `${frame}{${important(r.frame)}}`;
      if (r.media.length) block += `${media}{${important(r.media)}}`;
      if (block) css += QUERIES[d] ? `@media ${QUERIES[d]}{${block}}` : block;
      inherited = { ...inherited, ...set };
    }
  }
  return css;
}
