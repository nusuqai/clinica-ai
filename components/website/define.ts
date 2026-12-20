import type { ComponentType } from "react";
import type { ConfigValues, Field } from "@/lib/website/fields";
import type { SiteData } from "@/lib/website/types";

export interface SectionProps<C> {
  config: C;
  data: SiteData;
}

export type ComponentCategory =
  | "header"
  | "hero"
  | "about"
  | "services"
  | "doctors"
  | "offers"
  | "results"
  | "media"
  | "trust"
  | "reviews"
  | "help"
  | "custom"
  | "footer";

/** A named starting point: the options that make one component look different. */
export interface Variant<C = ConfigValues> {
  id: string;
  name: string;
  config: Partial<C>;
}

/** The clinic lists (doctors, offers…) a section can be built on. */
export type SiteList = {
  [K in keyof SiteData]: SiteData[K] extends unknown[] ? K : never;
}[keyof SiteData];

export interface SiteComponent {
  id: string;
  category: ComponentCategory;
  name: string;
  /** What it looks like and when to choose it. */
  description: string;
  /** The section is left out of a page while the clinic has none of these. */
  needs?: SiteList;
  fields: Field[];
  defaults: ConfigValues;
  /** The first is the component as it opens. */
  variants?: Variant[];
  Component: ComponentType<SectionProps<ConfigValues>>;
}

/**
 * Registers a website component. Checks that every default has a field and
 * every field a default, so a config can never hold something nobody can edit.
 */
export function defineComponent<C extends object>(
  def: Pick<SiteComponent, "id" | "category" | "name" | "description" | "needs"> & {
    defaults: C;
    variants?: Variant<C>[];
    fields: (Field & { key: keyof C & string })[];
    Component: ComponentType<SectionProps<C>>;
  }
): SiteComponent {
  const keys = new Set<string>(def.fields.map((f) => f.key));
  const mismatch = [
    ...Object.keys(def.defaults).filter((k) => !keys.has(k)),
    ...[...keys].filter((k) => !(k in def.defaults)),
  ];
  if (mismatch.length) throw new Error(`${def.id}: fields and defaults differ: ${mismatch}`);
  return def as unknown as SiteComponent;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Every option some variant of the component sets. */
const variantKeys = (c: SiteComponent) => [
  ...new Set((c.variants ?? []).flatMap((v) => Object.keys(v.config))),
];
const variantValue = (c: SiteComponent, v: Variant, key: string) =>
  v.config[key] ?? c.defaults[key];

/** Content someone typed: not a default, and not a variant's own sample. */
function isWritten(c: SiteComponent, key: string, value: unknown) {
  return (
    c.fields.find((f) => f.key === key)?.group === "content" &&
    ![c.defaults[key], ...c.variants!.map((v) => variantValue(c, v, key))].some((sample) =>
      same(sample, value)
    )
  );
}

/** Switches to another variant. Written content stays; everything else follows. */
export function applyVariant(c: SiteComponent, current: ConfigValues, variant: Variant) {
  const next = { ...current };
  for (const key of variantKeys(c))
    if (!isWritten(c, key, current[key])) next[key] = variantValue(c, variant, key);
  return next;
}

/** The variant a config currently matches, if any. */
export const currentVariant = (c: SiteComponent, config: ConfigValues) =>
  c.variants?.find((v) =>
    variantKeys(c).every(
      (key) => same(variantValue(c, v, key), config[key]) || isWritten(c, key, config[key])
    )
  );

/** Only the options that differ from the component's defaults. */
export const onlyChanges = (c: SiteComponent, config: ConfigValues): ConfigValues =>
  Object.fromEntries(Object.entries(config).filter(([key, v]) => !same(v, c.defaults[key])));
