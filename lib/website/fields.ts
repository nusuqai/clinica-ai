import type { ImageView } from "./image-view";
import type { Background, L10n, SiteData } from "./types";

/**
 * A component's configuration, described as data. The catalogue draws its
 * config panel from this list, and the same list (key, type, limits,
 * description) is what an AI reads to know what it may set.
 */

export type FieldGroup = "content" | "layout" | "style";

interface BaseField {
  key: string;
  label: string;
  /** What the option does, in one sentence. */
  description?: string;
  group: FieldGroup;
  /** Exact values, tucked under "إعدادات متقدمة". */
  advanced?: boolean;
  /**
   * The option that gives a design its shape. Each value has a variant, and
   * picking the variant is how it changes, so it is not shown a second time.
   */
  shape?: boolean;
  /**
   * Show the field only while another field has one of these values; with a
   * list, only while every one holds. Checked by scripts/website-manifest.mjs:
   * a rule may never hide an option that still changes the page.
   */
  when?: Condition | Condition[];
}

/** Another field of the same design, and the values it must have. */
export interface Condition {
  key: string;
  in: unknown[];
}

export interface LinkItem {
  label: L10n;
  href: string;
}

export interface ItemField {
  key: string;
  label: string;
  /** Text by default. */
  type?: "text" | "image" | "video" | "link";
  multiline?: boolean;
}

/** A row of a list written by hand: one text per item field. */
export type ListItem = Record<string, L10n>;

/** A row that can also hold images, videos and links. */
export type MediaItem = Record<string, L10n | string | null>;

export interface ActionItem {
  label: L10n;
  href: string;
  look: "solid" | "gradient" | "outline" | "soft";
}

export interface QuizQuestion {
  text: L10n;
  options: { label: L10n; serviceIds: string[] }[];
}

/** A spot on a drawing (x and y in percent), or a group of teeth. */
export interface DiagramPoint {
  label: L10n;
  x: number;
  y: number;
  teeth: number[];
  serviceIds: string[];
}

export type DiagramKind = "body" | "face" | "teeth";

/** A piece of a custom section. */
export interface Block {
  type: string;
  /** Neighbouring pieces that are not "full" share one row. */
  place: "full" | "start" | "middle" | "end";
  config: Record<string, unknown>;
}

/** The clinic lists a person can pick records from. */
export type RecordList = {
  [K in keyof SiteData]: SiteData[K] extends { id: string }[] ? K : never;
}[keyof SiteData];

export type Field = BaseField &
  (
    | { type: "text"; multiline?: boolean }
    | { type: "boolean" }
    | { type: "select"; options: { value: string; label: string }[] }
    | { type: "number"; min: number; max: number; step?: number; unit?: string }
    /** Value is #rrggbb, or null for "follow the palette". */
    | { type: "color" }
    | { type: "background" }
    | { type: "links"; max: number }
    /** Address of an image, or null for none. */
    | { type: "image" }
    /**
     * How an image shows on each screen size. `sizing: false` for a picture
     * that is the whole section's background: only fit, focus and zoom apply.
     * `image` names the option whose picture the focus is picked on.
     */
    | { type: "imageView"; sizing?: boolean; image?: string }
    | { type: "video" }
    | { type: "link" }
    | { type: "actions"; max: number }
    | { type: "items"; max: number; itemFields: ItemField[] }
    /** The visible parts, in order. A part left out of the value is hidden. */
    | { type: "parts"; options: { value: string; label: string }[] }
    /** Ids from one of the clinic's lists; none chosen = all of them. */
    | { type: "records"; from: RecordList }
    | { type: "record"; from: RecordList }
    | { type: "quiz"; max: number }
    | { type: "points"; diagram: DiagramKind }
    | { type: "blocks" }
    /** Floating contact buttons (see channels.ts). */
    | { type: "channels"; max: number }
  );

export type FieldType = Field["type"];
export type FieldValue =
  L10n | boolean | string | number | null | Background | ImageView | object[] | string[];
export type ConfigValues = Record<string, FieldValue>;

export const isFieldVisible = (field: Pick<Field, "when">, values: Record<string, unknown>) =>
  !field.when || [field.when].flat().every((w) => w.in.includes(values[w.key]));

/**
 * Gives options shared by many designs (sizes, headings, panels) the rules
 * they need in one design. A rule adds to one the option already has.
 */
export const withWhen = <F extends Pick<Field, "key" | "when">>(
  fields: F[],
  rules: Record<string, Condition | Condition[]>
): F[] =>
  fields.map((f) =>
    f.key in rules ? { ...f, when: [...[f.when ?? []].flat(), ...[rules[f.key]].flat()] } : f
  );
