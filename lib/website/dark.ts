import type { ConfigValues, Field } from "./fields";

/**
 * Options a section can set again for dark mode: its backgrounds, colours and
 * pictures. Everything else (texts, layout) is the same in both modes.
 */
export const DARK_FIELDS: readonly Field["type"][] = ["background", "color", "image"];

export const isDarkField = (field: Field) => DARK_FIELDS.includes(field.type) && !field.shape;

/** A section's dark mode values that this design has options for; null for none. */
export function darkValues(
  fields: Field[],
  dark: Record<string, unknown> | undefined
): ConfigValues | null {
  if (!dark) return null;
  const own = fields.filter((f) => isDarkField(f) && dark[f.key] !== undefined);
  return own.length
    ? (Object.fromEntries(own.map((f) => [f.key, dark[f.key]])) as ConfigValues)
    : null;
}
