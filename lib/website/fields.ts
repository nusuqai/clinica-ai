import type { Background, L10n } from "./types";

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
  /** Show the field only while another field has one of these values. */
  when?: { key: string; in: unknown[] };
}

export interface LinkItem {
  label: L10n;
  href: string;
}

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
  );

export type FieldType = Field["type"];
export type FieldValue = L10n | boolean | string | number | null | Background | LinkItem[];
export type ConfigValues = Record<string, FieldValue>;

export const isFieldVisible = (field: Field, values: ConfigValues) =>
  !field.when || field.when.in.includes(values[field.when.key]);
